import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';

// Build de producao com o banco PGlite local (distDir .next-pglite).
process.env.MEQE_LOCAL_PGLITE = '1';
process.env.NODE_ENV = 'production';

const nextCli = resolve('node_modules/next/dist/bin/next');
const result = spawnSync(process.execPath, [nextCli, 'build'], { stdio: 'inherit', env: process.env });
process.exit(result.status ?? 1);
