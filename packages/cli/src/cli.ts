import { spawn } from 'node:child_process';
import { hostname } from 'node:os';
import { createInterface } from 'node:readline/promises';
import { setTimeout as sleep } from 'node:timers/promises';
import { defaultStore } from './credentials';
import { main } from './main';
import type { Context } from './context';
import packageJson from '../package.json' with { type: 'json' };

function openBrowser(url: string) {
  const [command, args] =
    process.platform === 'darwin'
      ? ['open', [url]]
      : process.platform === 'win32'
        ? ['cmd', ['/c', 'start', '""', url]]
        : ['xdg-open', [url]];
  try {
    const child = spawn(command, args, { stdio: 'ignore', detached: true });
    child.on('error', () => {});
    child.unref();
  } catch {
    // The address is printed too, so a missing opener is no failure.
  }
}

const interactive = Boolean(process.stdin.isTTY && process.stdout.isTTY) && !process.env.CI;

const ctx: Context = {
  cwd: process.cwd(),
  env: process.env,
  interactive,
  out: (line = '') => process.stdout.write(`${line}\n`),
  err: (line = '') => process.stderr.write(`${line}\n`),
  async ask(question) {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    try {
      return (await rl.question(question)).trim();
    } finally {
      rl.close();
    }
  },
  fetch: globalThis.fetch,
  open: openBrowser,
  sleep: (ms) => sleep(ms),
  credentials: await defaultStore(process.env),
  hostname: hostname(),
  exec: (command, args, cwd) =>
    new Promise((resolve) => {
      // On Windows, package managers are .cmd scripts, which only a shell can start.
      const child = spawn(command, args, {
        cwd,
        stdio: 'inherit',
        shell: process.platform === 'win32',
      });
      child.on('error', () => resolve(127));
      child.on('close', (code) => resolve(code ?? 1));
    }),
};

process.exitCode = await main(ctx, process.argv.slice(2), packageJson.version);
