import { cpSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const src = join(process.cwd(), 'src', 'generated', 'prisma');
const dest = join(process.cwd(), 'dist', 'generated', 'prisma');

if (existsSync(src)) {
    mkdirSync(dest, { recursive: true });
    for (const f of readdirSync(src)) {
        if (f.endsWith('.node')) cpSync(join(src, f), join(dest, f));
    }
}