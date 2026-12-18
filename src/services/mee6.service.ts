import { env } from '../config/env.js';
import { redis } from './redis.service.js';
import type { Mee6Player, Mee6Level } from '../types/mee6.types.js';
import { logger } from '../utils/logger.js';

const MEE6_CACHE_TTL_SECONDS = 5 * 60;

async function fetchLeaderboard(): Promise<Mee6Player[]> {
    const cacheKey = `mee6:leaderboard:${env.GUILD_ID}`;

    const cached = await redis.get(cacheKey);
    if (cached) {
        logger.debug('[MEE6] Cache hit (Redis)');
        return JSON.parse(cached) as Mee6Player[];
    }

    logger.info('[MEE6] Cache miss, fetching from API');

    const url = `https://mee6.xyz/api/plugins/levels/leaderboard/${env.GUILD_ID}?limit=1000&page=0`;

    const response = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Triarch Backend)' },
    });

    if (!response.ok) {
        throw new Error(`MEE6 API error: ${response.status}`);
    }

    const data = await response.json();
    const players: Mee6Player[] = data.players || [];

    await redis.setex(cacheKey, MEE6_CACHE_TTL_SECONDS, JSON.stringify(players));

    return players;
}

export async function getMee6Level(discordId: string): Promise<Mee6Level | null> {
    try {
        const players = await fetchLeaderboard();
        const player = players.find((p) => p.id === discordId);

        if (!player) {
            return null;
        }

        return {
            level: player.level,
            xp: player.xp,
            messages: player.message_count,
            rank: players.indexOf(player) + 1,
        };
    } catch (error) {
        logger.error({ err: error, discordId }, 'Error fetching MEE6 level');
        return null;
    }
}