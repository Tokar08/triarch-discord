import { Router, Request, Response } from 'express';
import authRoutes from './auth.routes.js';
import profileRoutes from './profile.routes.js';
import syncRoutes from './sync.routes.js';
import leaderboardRoutes from './leaderboard.routes.js';
import {apiLimiter} from "../middleware/rateLimiter.js";
import { redis } from '../services/redis.service.js';
import { prisma } from '../services/prisma.service.js';

const router = Router();

router.get('/', (req: Request, res: Response) => {
    res.json({
        message: 'Triarch Discord Backend is running',
        timestamp: new Date().toISOString()
    });
});

router.get('/health', async (req: Request, res: Response) => {
    const [redisStatus, postgresStatus] = await Promise.all([
        (async () => {
            try {
                await redis.ping();
                return 'up';
            } catch {
                return 'down';
            }
        })(),
        (async () => {
            try {
                await prisma.$queryRaw`SELECT 1`;
                return 'up';
            } catch {
                return 'down';
            }
        })(),
    ]);

    const healthy = redisStatus === 'up' && postgresStatus === 'up';

    res.status(healthy ? 200 : 503).json({
        status: healthy ? 'ok' : 'degraded',
        redis: redisStatus,
        postgres: postgresStatus,
        uptime: process.uptime(),
        timestamp: new Date().toISOString(),
    });
});

router.use('/api/auth', authRoutes);
router.use('/api/profile', apiLimiter, profileRoutes);
router.use('/api/internal/sync', syncRoutes);
router.use('/api/leaderboard', apiLimiter, leaderboardRoutes);

export default router;