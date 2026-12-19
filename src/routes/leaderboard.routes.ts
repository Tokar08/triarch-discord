import { Router, Request, Response, NextFunction } from 'express';
import { z as zod } from 'zod';
import { getMee6Leaderboard } from '../services/mee6.service.js';

const router = Router();

const leaderboardQuerySchema = zod.object({
    limit: zod.coerce.number().int().min(1).max(1000).default(50),
});

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const validation = leaderboardQuerySchema.safeParse(req.query);
        if (!validation.success) {
            return res.status(400).json({
                error: 'Invalid query parameters',
                details: validation.error.issues,
            });
        }

        const { limit } = validation.data;
        const players = await getMee6Leaderboard();

        res.json(players.slice(0, limit).map((player, index) => ({
            rank: index + 1,
            discordId: player.id,
            username: player.username,
            avatar: player.avatar,
            level: player.level,
            xp: player.xp,
            messages: player.message_count,
        })));
    } catch (error) {
        next(error);
    }
});

export default router;
