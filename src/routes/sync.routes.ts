import { Router, Request, Response, NextFunction } from 'express';
import { env } from '../config/env.js';
import { syncMee6Stats } from '../services/sync.service.js';

const router = Router();

router.post('/', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const secret = req.header('x-sync-secret');
        if (secret !== env.SYNC_SECRET) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        const result = await syncMee6Stats();
        res.json(result);
    } catch (error) {
        next(error);
    }
});

export default router;
