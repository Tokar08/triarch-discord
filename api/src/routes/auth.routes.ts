import { Router, Request, Response, NextFunction, CookieOptions } from 'express';
import { z as zod } from 'zod';
import { env } from '../config/env.js';
import { generateAuthUrl, exchangeCodeForToken, fetchDiscordUser, fetchGuildMember } from '../services/discord.service.js';
import { createSession, deleteSession, SESSION_TTL } from '../services/session.service.js';
import { upsertOnLogin } from '../services/user.service.js';
import { logger } from '../utils/logger.js';
import { authLimiter } from '../middleware/rateLimiter.js';

const router = Router();

const cookieOptions: CookieOptions = {
    httpOnly: true,
    path: '/',
    sameSite: env.NODE_ENV === 'production' ? 'none' : 'lax',
    secure: env.NODE_ENV === 'production',
};

const callbackQuerySchema = zod.object({
    code: zod.string().min(1, 'Code is required'),
    state: zod.string().min(1, 'State is required'),
});

router.get('/login', (req: Request, res: Response) => {
    const { url, state } = generateAuthUrl();

    res.cookie('oauth_state', state, {
        ...cookieOptions,
        maxAge: 10 * 60 * 1000,
    });

    res.redirect(url);
});

router.get('/callback', authLimiter, async (req: Request, res: Response, next: NextFunction) => {
    try {
        const validation = callbackQuerySchema.safeParse(req.query);
        if (!validation.success) {
            return res.status(400).json({
                error: 'Invalid query parameters',
                details: validation.error.issues
            });
        }

        const { code, state } = validation.data;

        if (state !== req.cookies?.oauth_state) {
            return res.status(403).json({ error: 'Invalid state parameter' });
        }

        res.clearCookie('oauth_state', cookieOptions);

        const accessToken = await exchangeCodeForToken(code);
        const user = await fetchDiscordUser(accessToken);
        const member = await fetchGuildMember(accessToken);

        await upsertOnLogin(user.id, user, member);

        const sessionToken = await createSession({
            discordId: user.id,
            username: user.global_name || user.username,
            avatar: user.avatar,
            nick: member?.nick ?? null,
        });

        res.cookie('session', sessionToken, {
            ...cookieOptions,
            maxAge: SESSION_TTL * 1000,
        });

        logger.info({ discordId: user.id, username: user.username }, 'User successfully logged in');

        res.redirect(`${env.FRONTEND_URL}/profile`);
    } catch (error) {
        next(error);
    }
});

router.get('/logout', async (req: Request, res: Response) => {
    const sessionToken = req.cookies?.session;

    if (sessionToken) {
        await deleteSession(sessionToken);
    }

    res.clearCookie('session', cookieOptions);
    res.redirect(`${env.FRONTEND_URL}/`);
});

export default router;