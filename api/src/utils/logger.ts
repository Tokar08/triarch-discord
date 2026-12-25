import pino from 'pino';
import { env } from '../config/env.js';

export const logger = pino({
    level: 'info',
    base: {
        pid: undefined,
    },
    timestamp: pino.stdTimeFunctions.isoTime,
    transport: env.NODE_ENV !== 'production' ? { target: 'pino-pretty' } : undefined,
});