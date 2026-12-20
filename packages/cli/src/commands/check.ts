import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { isAbsolute, join, relative } from 'node:path';
import { FORMATS, json, prompt, sarif, text, type Format } from '../check/format';
import { applyLevels, runChecks } from '../check/rules';
import { loadProject } from '../config';
import { CliError, type Context } from '../context';
import { scanMarkers } from '../markers/scan';
import { BUNDLE_FILE, PULL_DIR } from './pull';

export interface CheckOptions {
  file?: string | undefined;
  format?: string | undefined;
  version: string;
}

/**
 * Checks the pulled file (or one passed with `--file`) and the source's markers against each
 * other. Reads only: it makes no request and writes no file. Returns the exit code.
 */
export async function check(ctx: Context, options: CheckOptions): Promise<number> {
  const format = (options.format ?? 'text') as Format;
  if (!FORMATS.includes(format)) {
    throw new CliError(`--format is one of ${FORMATS.join(', ')}.`, 2);
  }
  const project = await loadProject(ctx.cwd);
  const path = options.file
    ? isAbsolute(options.file)
      ? options.file
      : join(ctx.cwd, options.file)
    : join(project.root, PULL_DIR, BUNDLE_FILE);
  if (!existsSync(path)) {
    throw new CliError(
      options.file
        ? `No file at ${options.file}.`
        : 'Nothing to check yet. Run `stephook pull` first, or pass a file with --file.',
    );
  }
  let raw: unknown;
  try {
    raw = JSON.parse(await readFile(path, 'utf8'));
  } catch (error) {
    throw new CliError(`${relative(ctx.cwd, path)} is not JSON: ${(error as Error).message}`);
  }

  const scan = await scanMarkers(project.root);
  const findings = applyLevels(runChecks(raw, scan), project.config.checks);
  const shown = relative(ctx.cwd, path);
  const checked = !shown || shown.startsWith('..') ? path : shown;
  const output =
    format === 'json'
      ? json(findings)
      : format === 'sarif'
        ? sarif(findings, options.version)
        : format === 'prompt'
          ? prompt(findings)
          : text(findings, checked);
  ctx.out(output);
  return findings.some((finding) => finding.level === 'error') ? 1 : 0;
}
