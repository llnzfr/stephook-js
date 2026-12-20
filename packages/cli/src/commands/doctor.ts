import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { validateBundle } from '@stephook/protocol/validate';
import { credential, DEFAULT_ORIGIN, origin } from '../api';
import { findConfig, loadProject } from '../config';
import type { Context } from '../context';
import { asLocalBundle } from './dev';
import { BUNDLE_FILE, PULL_DIR } from './pull';

type Status = 'ok' | 'warn' | 'fail';
const MARK: Record<Status, string> = { ok: '✓', warn: '!', fail: '✗' };

async function versionOf(root: string, name: string): Promise<string | undefined> {
  // Look in this folder and each one above, as Node does.
  let dir = root;
  for (;;) {
    const path = join(dir, 'node_modules', name, 'package.json');
    if (existsSync(path)) {
      try {
        return (JSON.parse(await readFile(path, 'utf8')) as { version?: string }).version;
      } catch {
        return undefined;
      }
    }
    const parent = join(dir, '..');
    if (parent === dir) return undefined;
    dir = parent;
  }
}

/**
 * What is set up and what isn't, for a person or an issue report. Reads only, and makes no network
 * request.
 */
export async function doctor(ctx: Context, version: string): Promise<number> {
  const lines: [Status, string][] = [];
  const add = (status: Status, text: string) => lines.push([status, text]);

  const major = Number(process.versions.node.split('.')[0]);
  add(major >= 22 ? 'ok' : 'fail', `Node ${process.versions.node}, stephook ${version}`);

  const sdk = await versionOf(ctx.cwd, '@stephook/sdk');
  add(
    sdk ? 'ok' : 'warn',
    sdk ? `@stephook/sdk ${sdk}` : '@stephook/sdk is not installed here (fine for a script tag)',
  );

  const configPath = findConfig(ctx.cwd);
  let root = ctx.cwd;
  if (!configPath) {
    add('warn', 'No stephook.config.ts: run `stephook init`');
  } else {
    try {
      const project = await loadProject(ctx.cwd);
      root = project.root;
      const where = relative(ctx.cwd, configPath) || configPath;
      add(
        project.config.siteKey ? 'ok' : 'warn',
        project.config.siteKey
          ? `${where} links site key ${project.config.siteKey}`
          : `${where} has no site key: run \`stephook link\``,
      );
    } catch (error) {
      add('fail', (error as Error).message);
    }
  }

  const cred = await credential(ctx).catch(() => undefined);
  const at = origin(ctx) === DEFAULT_ORIGIN ? '' : ` at ${origin(ctx)}`;
  add(
    cred ? 'ok' : 'warn',
    cred
      ? `Signed in${at} with ${cred.from === 'env' ? 'STEPHOOK_TOKEN' : '`stephook login`'}`
      : 'Not signed in: `stephook login`, or STEPHOOK_TOKEN in CI',
  );

  const file = join(root, PULL_DIR, BUNDLE_FILE);
  const shown = relative(ctx.cwd, file);
  if (!existsSync(file)) {
    add('warn', `No ${shown}: run \`stephook pull\``);
  } else {
    try {
      const raw = JSON.parse(await readFile(file, 'utf8')) as Record<string, unknown>;
      const result = validateBundle({
        ...(asLocalBundle(raw) as object),
        configHash: '0'.repeat(64),
      });
      const journeys = Array.isArray(raw.journeys) ? raw.journeys.length : 0;
      const what = raw.draft === true ? 'the draft' : `version ${String(raw.version)}`;
      add(
        result.ok ? 'ok' : 'fail',
        result.ok
          ? `${shown} holds ${what}, ${journeys} journey${journeys === 1 ? '' : 's'}`
          : `${shown} is not valid: run \`stephook check\` for details`,
      );
    } catch {
      add('fail', `${shown} is not JSON: run \`stephook pull\` again`);
    }
  }

  const playwright =
    (await versionOf(root, '@playwright/test')) ?? (await versionOf(root, 'playwright'));
  add(
    playwright ? 'ok' : 'warn',
    playwright
      ? `Playwright ${playwright}, for tests with @stephook/sdk/testing`
      : 'Playwright is not installed: needed only for tests with @stephook/sdk/testing',
  );

  for (const [status, text] of lines) ctx.out(`${MARK[status]} ${text}`);
  return lines.some(([status]) => status === 'fail') ? 1 : 0;
}
