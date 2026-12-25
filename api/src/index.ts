import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import routes from './routes/index.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { logger } from './utils/logger.js';
import { redis } from './services/redis.service.js';
import { prisma } from './services/prisma.service.js';
import helmet from "helmet";

const app = express();

if (env.NODE_ENV === 'production') {
    app.set('trust proxy', 1);
}

app.use(helmet());

app.use(cors({
    origin: env.FRONTEND_URL,
    credentials: true,
}));
app.use(express.json());
app.use(cookieParser());

app.use('/', routes);
app.use(notFoundHandler);
app.use(errorHandler);

const server = app.listen(env.PORT, '0.0.0.0', () => {
    logger.info(`Triarch Backend listening on http://localhost:${env.PORT}`);
});

function shutdown(signal: string) {
    logger.info({ signal }, 'Graceful shutdown started');

    const failsafe = setTimeout(() => process.exit(1), 10_000);
    failsafe.unref();

    server.close(async () => {
        try {
            await redis.quit();
            await prisma.$disconnect();
            process.exit(0);
        } catch (error) {
            logger.error({ err: error }, 'Graceful shutdown failed');
            process.exit(1);
        }
    });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));