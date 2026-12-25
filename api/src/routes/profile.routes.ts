import { Router, Request, Response } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { getUserByDiscordId } from '../services/user.service.js';

const router = Router();

router.get('/', requireAuth, async (req: Request, res: Response) => {
    const session = (req as any).session;

    const user = await getUserByDiscordId(session.discordId);
    if (!user) {
        return res.status(404).json({ error: 'Пользователь не найден' });
    }

    res.json({ user });
});

export default router;
