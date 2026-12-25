import { prisma } from './prisma.service.js';
import { getMee6Level } from './mee6.service.js';
import type { DiscordUser, DiscordGuildMember } from '../types/discord.types.js';
import { logger } from '../utils/logger.js';

export async function upsertOnLogin(
    discordId: string,
    profile: DiscordUser,
    member: DiscordGuildMember | null,
) {
    const now = new Date();
    const username = profile.global_name || profile.username;

    const membership = member
        ? {
            isMember: true,
            leftAt: null,
            joinedAt: new Date(member.joined_at),
            nick: member.nick,
            roles: member.roles,
        }
        : {
            isMember: false,
            leftAt: now,
        };

    const mee6 = await getMee6Level(discordId);
    const mee6Stats = mee6
        ? {
            level: mee6.level,
            xp: mee6.xp,
            messages: mee6.messages,
            rank: mee6.rank,
            lastSyncAt: now,
        }
        : {};

    const user = await prisma.user.upsert({
        where: { discordId },
        create: {
            discordId,
            username,
            avatar: profile.avatar,
            lastLoginAt: now,
            ...membership,
            ...mee6Stats,
        },
        update: {
            username,
            avatar: profile.avatar,
            lastLoginAt: now,
            ...membership,
            ...mee6Stats,
        },
    });

    logger.info({ discordId, isMember: user.isMember }, 'User upserted on login');
    return user;
}

export async function getUserByDiscordId(discordId: string) {
    return prisma.user.findUnique({ where: { discordId } });
}
