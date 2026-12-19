import { prisma } from './prisma.service.js';
import { fetchMee6LeaderboardFresh } from './mee6.service.js';
import { logger } from '../utils/logger.js';

export interface SyncResult {
    updated: number;
    snapshotsCreated: number;
    activeDetected: number;
    durationMs: number;
}

export async function syncMee6Stats(): Promise<SyncResult> {
    const startedAt = Date.now();
    logger.info('MEE6 sync started');

    const players = await fetchMee6LeaderboardFresh();
    const users = await prisma.user.findMany({
        select: { id: true, discordId: true, xp: true },
    });
    const usersByDiscordId = new Map(users.map((user) => [user.discordId, user]));

    const now = new Date();
    const dayStart = new Date(now);
    dayStart.setUTCHours(0, 0, 0, 0);

    const snapshotRows = await prisma.levelSnapshot.findMany({
        where: { recordedAt: { gte: dayStart } },
        select: { userId: true },
        distinct: ['userId'],
    });
    const snapshottedToday = new Set(snapshotRows.map((row) => row.userId));

    let updated = 0;
    let activeDetected = 0;
    const snapshots: {
        userId: string;
        level: number;
        xp: number;
        messages: number;
        rank: number;
        recordedAt: Date;
    }[] = [];

    for (let index = 0; index < players.length; index += 1) {
        const player = players[index];
        const user = usersByDiscordId.get(player.id);
        if (!user) {
            continue;
        }

        const rank = index + 1;
        const isActive = player.xp > user.xp;

        await prisma.user.update({
            where: { id: user.id },
            data: {
                level: player.level,
                xp: player.xp,
                messages: player.message_count,
                rank,
                lastSyncAt: now,
                ...(isActive ? { lastActiveAt: now } : {}),
            },
        });

        updated += 1;
        if (isActive) {
            activeDetected += 1;
        }

        if (!snapshottedToday.has(user.id)) {
            snapshots.push({
                userId: user.id,
                level: player.level,
                xp: player.xp,
                messages: player.message_count,
                rank,
                recordedAt: now,
            });
            snapshottedToday.add(user.id);
        }
    }

    const created = snapshots.length > 0
        ? await prisma.levelSnapshot.createMany({ data: snapshots })
        : { count: 0 };

    const result: SyncResult = {
        updated,
        snapshotsCreated: created.count,
        activeDetected,
        durationMs: Date.now() - startedAt,
    };

    logger.info(result, 'MEE6 sync finished');
    return result;
}
