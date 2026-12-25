import { z as zod } from 'zod';
import dotenv from 'dotenv';

dotenv.config();

const envSchema = zod.object({
    PORT: zod.coerce.number().default(3001),
    NODE_ENV: zod.enum(['development', 'production', 'test']).default('development'),
    DISCORD_CLIENT_ID: zod.string().min(1, 'DISCORD_CLIENT_ID is required'),
    DISCORD_CLIENT_SECRET: zod.string().min(1, 'DISCORD_CLIENT_SECRET is required'),
    GUILD_ID: zod.string().regex(/^\d+$/, 'GUILD_ID must be a number'),
    DISCORD_REDIRECT_URI: zod.string().url('DISCORD_REDIRECT_URI must be a valid URL'),
    DISCORD_SCOPES: zod.string().min(1, 'DISCORD_SCOPES is required'),
    FRONTEND_URL: zod.string().url('FRONTEND_URL must be a valid URL').default('http://localhost:3000'),
    REDIS_URL: zod.string().url('REDIS_URL must be a valid URL'),
    DATABASE_URL: zod.string().url('DATABASE_URL must be a valid URL'),
    SYNC_SECRET: zod.string().min(16, 'SYNC_SECRET must be at least 16 characters'),
});

export const env = envSchema.parse(process.env);