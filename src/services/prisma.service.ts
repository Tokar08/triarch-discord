import { PrismaClient } from '../generated/prisma/client.js';
import { logger } from '../utils/logger.js';

export const prisma = new PrismaClient();

prisma.$connect()
    .then(() => logger.info('PostgreSQL connected (Prisma)'))
    .catch((error) => logger.error({ err: error }, 'PostgreSQL connection error'));
