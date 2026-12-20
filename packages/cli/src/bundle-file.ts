import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { isAbsolute, join, relative } from 'node:path';
import type { SiteBundle } from '@stephook/protocol';
import { validateBundle } from '@stephook/protocol/validate';
import { forValidation } from './check/rules';
import { BUNDLE_FILE, PULL_DIR } from './commands/pull';
import type { Project } from './config';
import { CliError, type Context } from './context';

/** The file a command reads: the one passed with `--file`, or the pulled one. */
export function bundleFile(
  ctx: Context,
  project: Project,
  file: string | undefined,
  nothingYet: string,
): string {
  const path = file
    ? isAbsolute(file)
      ? file
      : join(ctx.cwd, file)
    : join(project.root, PULL_DIR, BUNDLE_FILE);
  if (!existsSync(path)) throw new CliError(file ? `No file at ${file}.` : nothingYet);
  return path;
}

/** What is wrong with a file, briefly: the first few errors, and where to see them all. */
export function invalid(shown: string, errors: { path: string; message: string }[]): string {
  const first = errors.slice(0, 5).map(({ path, message }) => `  ${message} (${path})`);
  const more = errors.length > 5 ? [`  …and ${errors.length - 5} more.`] : [];
  return [`${shown} is not valid:`, ...first, ...more, 'Run `stephook check` for details.'].join(
    '\n',
  );
}

/** Reads a bundle file and checks it, as `stephook check` would. */
export async function loadBundle(ctx: Context, path: string): Promise<SiteBundle> {
  const shown = relative(ctx.cwd, path) || path;
  let raw: unknown;
  try {
    raw = JSON.parse(await readFile(path, 'utf8'));
  } catch (error) {
    throw new CliError(`${shown} is not JSON: ${(error as Error).message}`);
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new CliError(`${shown} is not a site bundle.`);
  }
  const result = validateBundle(forValidation(raw as Record<string, unknown>));
  if (!result.ok) throw new CliError(invalid(shown, result.errors));
  return result.bundle;
}
