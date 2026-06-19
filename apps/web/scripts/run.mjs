import { spawnSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootEnvPath = join(__dirname, '../../../.env');

function resolvePort() {
  if (process.env.WEB_PORT) return process.env.WEB_PORT;
  if (process.env.PORT) return process.env.PORT;
  if (existsSync(rootEnvPath)) {
    const match = readFileSync(rootEnvPath, 'utf8').match(/^WEB_PORT=(\d+)/m);
    if (match) return match[1];
  }
  return '3002';
}

const port = resolvePort();
const mode = process.argv[2] === 'start' ? 'start' : 'dev';

spawnSync('next', [mode, '-p', port], {
  stdio: 'inherit',
  shell: true,
  env: { ...process.env, PORT: port },
});
