import { existsSync } from 'node:fs';
import { copyFile, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isBriefPrefix } from './briefs';
import { CliError } from './context';

export const CONFIG_FILES = ['stephook.config.ts', 'stephook.config.mjs', 'stephook.config.js'];

/** What the CLI reads from `stephook.config.ts`. */
export interface Config {
  /** The site key of the environment this repository's pages use. Public. */
  siteKey?: string;
  /** How serious each of `stephook check`'s checks is, by its id: `off`, `warn` or `error`. */
  checks?: Record<string, 'off' | 'warn' | 'error'>;
  /** Where the site serves its briefs, as set in the dashboard: `/steps` unless it says otherwise. */
  briefPrefix?: string;
}

export interface Project {
  /** The folder that holds the config file, or the folder the command ran in when there is none. */
  root: string;
  configPath?: string;
  config: Config;
}

/** Looks for a config file in `cwd` and each folder above it, stopping at a repository's root. */
export function findConfig(cwd: string): string | undefined {
  let dir = cwd;
  for (;;) {
    for (const name of CONFIG_FILES) {
      const path = join(dir, name);
      if (existsSync(path)) return path;
    }
    if (existsSync(join(dir, '.git'))) return undefined;
    const parent = dirname(dir);
    if (parent === dir) return undefined;
    dir = parent;
  }
}

/** The errors Node gives when it reads an ES module as CommonJS. */
const READ_AS_COMMONJS = /Unexpected token 'export'|Cannot use import statement outside a module/;

/**
 * Imports the config. Node runs a TypeScript config by stripping its types, as it does any `.ts`
 * file. In a package whose `package.json` says `"type": "commonjs"`, Node reads a `.ts` or `.js`
 * file as CommonJS, so the config's `export default` fails. The config is always an ES module,
 * so it is then read again from a copy named `.mts`, in a folder of its own that is removed after.
 */
async function importConfig(configPath: string): Promise<{ default?: unknown }> {
  try {
    return (await import(`${pathToFileURL(configPath).href}?t=${Date.now()}`)) as {
      default?: unknown;
    };
  } catch (error) {
    if (configPath.endsWith('.mjs') || !READ_AS_COMMONJS.test(String(error))) throw error;
  }
  const dir = await mkdtemp(join(tmpdir(), 'stephook-config-'));
  const copy = join(
    dir,
    configPath.endsWith('.ts') ? 'stephook.config.mts' : 'stephook.config.mjs',
  );
  try {
    await copyFile(configPath, copy);
    return (await import(pathToFileURL(copy).href)) as { default?: unknown };
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

export async function loadProject(cwd: string): Promise<Project> {
  const configPath = findConfig(cwd);
  if (!configPath) return { root: cwd, config: {} };
  let module: { default?: unknown };
  try {
    module = await importConfig(configPath);
  } catch (error) {
    throw new CliError(`Could not load ${basename(configPath)}: ${(error as Error).message}`);
  }
  const value = module.default;
  if (value !== undefined && (typeof value !== 'object' || value === null)) {
    throw new CliError(`${basename(configPath)} must export an object as its default export.`);
  }
  const config = (value ?? {}) as Record<string, unknown>;
  if (config.siteKey !== undefined && typeof config.siteKey !== 'string') {
    throw new CliError(`siteKey in ${basename(configPath)} must be a string.`);
  }
  if (config.checks !== undefined) {
    const checks = config.checks;
    const valid =
      typeof checks === 'object' &&
      checks !== null &&
      Object.values(checks).every(
        (level) => level === 'off' || level === 'warn' || level === 'error',
      );
    if (!valid) {
      throw new CliError(
        `checks in ${basename(configPath)} must map check ids to 'off', 'warn' or 'error'.`,
      );
    }
  }
  if (
    config.briefPrefix !== undefined &&
    (typeof config.briefPrefix !== 'string' || !isBriefPrefix(config.briefPrefix))
  ) {
    throw new CliError(
      `briefPrefix in ${basename(configPath)} must be a path such as '/steps', with no trailing /.`,
    );
  }
  return { root: dirname(configPath), configPath, config: config as Config };
}

const SITE_KEY = /^[a-z0-9]+_[a-z0-9]+$/;

export function isSiteKey(value: string): boolean {
  return SITE_KEY.test(value);
}

/**
 * Sets `siteKey` in the config file and returns the file's path. A new file holds only the key. In
 * a file that exists, the line with `siteKey` is changed, or one is added at the top of the default
 * export. A file the CLI can't change safely is left alone, and the error says what to add.
 */
export async function writeSiteKey(project: Project, siteKey: string): Promise<string> {
  if (!isSiteKey(siteKey)) throw new CliError(`Not a site key: ${siteKey}`);
  const line = `siteKey: '${siteKey}'`;
  if (!project.configPath) {
    const path = join(project.root, 'stephook.config.ts');
    await writeFile(path, `export default {\n  ${line},\n};\n`);
    return path;
  }
  const source = await readFile(project.configPath, 'utf8');
  const existing = /(["']?)siteKey\1\s*:\s*(["'`])[^"'`\n]*\2/;
  let next: string | undefined;
  if (existing.test(source)) {
    next = source.replace(existing, line);
  } else {
    const opening = /export\s+default\s+(?:defineConfig\(\s*)?\{[ \t]*\n?/;
    const match = opening.exec(source);
    if (match) {
      const at = match.index + match[0].length;
      const newline = match[0].endsWith('\n') ? '' : '\n';
      next = `${source.slice(0, at)}${newline}  ${line},\n${source.slice(at)}`;
    }
  }
  if (next === undefined) {
    throw new CliError(
      `Could not add the site key to ${basename(project.configPath)}. Add this to its default export:\n  ${line},`,
    );
  }
  await writeFile(project.configPath, next);
  return project.configPath;
}
