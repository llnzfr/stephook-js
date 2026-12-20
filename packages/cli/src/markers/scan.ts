import { execFile } from 'node:child_process';
import { open, readdir } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';

/**
 * Finds `data-stephook-key` values by plain text search, the same in any framework or template
 * language. A key built at run time (from a variable or a template string) can't be found, by
 * design: only literal keys are reported.
 */

/** Folders that hold dependencies or build output, never a site's own source. */
export const SKIPPED_DIRS = new Set([
  'node_modules',
  '.git',
  '.stephook',
  'dist',
  'build',
  'out',
  'coverage',
  'vendor',
  '.next',
  '.nuxt',
  '.output',
  '.svelte-kit',
  '.astro',
  '.turbo',
  '.vercel',
  '.netlify',
  '.cache',
  '.parcel-cache',
]);

const BINARY =
  /\.(png|jpe?g|gif|webp|avif|ico|bmp|tiff?|woff2?|ttf|otf|eot|mp[34]|webm|mov|wav|ogg|pdf|zip|gz|tgz|br|zst|wasm|exe|dll|so|dylib|jar|class|psd|sketch|fig|lock|db|sqlite)$/i;
const MAX_BYTES = 2 * 1024 * 1024;

/**
 * The attribute, an `=` or `:` (an attribute, or a key in an object of props), an optional `{` for
 * JSX, an optional outer quote for a bound attribute (`:data-stephook-key="'x'"`), then the value in
 * quotes. An unquoted value counts only where HTML allows it, so a JSX variable never matches.
 */
const KEY =
  /data-stephook-key["']?\s*[=:]\s*\{?\s*(?:["']\s*)?(?:(["'`])([a-z0-9-]{1,64})\1|([a-z0-9-]{1,64})(?=[\s>/]))/g;
const VALUE = 'data-stephook-value';

export interface FoundKey {
  key: string;
  /** Some element with this key also carries `data-stephook-value`: one per row of a list. */
  repeats: boolean;
  /** Where it was found, relative to the repository's root, with `/`. */
  sources: string[];
}

export interface ScanResult {
  keys: FoundKey[];
  files: number;
  /** The folder paths are relative to: the repository's root, or the folder scanned. */
  base: string;
}

/** The keys in one file's text, each with whether that element carries a value too. */
export function keysInText(text: string): { key: string; repeats: boolean }[] {
  const found: { key: string; repeats: boolean }[] = [];
  for (const match of text.matchAll(KEY)) {
    const key = match[2] ?? match[3];
    if (!key) continue;
    const at = match.index;
    // The element is the text from the `<` before the attribute to the next `<`, within reach.
    const lt = text.lastIndexOf('<', at);
    const start = lt === -1 || at - lt > 1000 ? Math.max(0, at - 300) : lt;
    const nextLt = text.indexOf('<', at + match[0].length);
    const end = nextLt === -1 || nextLt - at > 1000 ? Math.min(text.length, at + 1000) : nextLt;
    found.push({ key, repeats: text.slice(start, end).includes(VALUE) });
  }
  return found;
}

const git = (cwd: string, args: string[]) =>
  new Promise<string | undefined>((resolve) => {
    execFile('git', args, { cwd, maxBuffer: 64 * 1024 * 1024 }, (error, stdout) =>
      resolve(error ? undefined : stdout),
    );
  });

function skipped(path: string): boolean {
  return path.split(/[\\/]/).some((part) => SKIPPED_DIRS.has(part)) || BINARY.test(path);
}

async function walk(root: string, dir = root, files: string[] = []): Promise<string[]> {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!SKIPPED_DIRS.has(entry.name)) await walk(root, join(dir, entry.name), files);
    } else if (entry.isFile() && !BINARY.test(entry.name)) {
      files.push(relative(root, join(dir, entry.name)));
    }
  }
  return files;
}

/**
 * The files to search under `root`: what git tracks or would track (so `.gitignore` holds), or
 * every file when `root` is not in a repository. Dependencies and build output are always left out.
 */
async function sourceFiles(root: string): Promise<{ files: string[]; base: string }> {
  const top = (await git(root, ['rev-parse', '--show-toplevel']))?.trim();
  const listed = top
    ? await git(root, ['ls-files', '-z', '--cached', '--others', '--exclude-standard'])
    : undefined;
  if (top && listed !== undefined) {
    return { files: listed.split('\0').filter((path) => path && !skipped(path)), base: top };
  }
  return { files: await walk(root), base: root };
}

async function readText(path: string): Promise<string | undefined> {
  const handle = await open(path, 'r').catch(() => undefined);
  if (!handle) return undefined;
  try {
    const { size } = await handle.stat();
    if (size > MAX_BYTES) return undefined;
    const buffer = await handle.readFile();
    if (buffer.subarray(0, 8000).includes(0)) return undefined;
    return buffer.toString('utf8');
  } finally {
    await handle.close();
  }
}

export async function scanMarkers(root: string): Promise<ScanResult> {
  const { files, base } = await sourceFiles(root);
  const keys = new Map<string, { repeats: boolean; sources: Set<string> }>();
  let searched = 0;
  for (const file of files) {
    const text = await readText(join(root, file));
    if (text === undefined) continue;
    searched += 1;
    if (!text.includes('data-stephook-key')) continue;
    const source = relative(base, join(root, file)).split(sep).join('/');
    for (const { key, repeats } of keysInText(text)) {
      const entry = keys.get(key) ?? { repeats: false, sources: new Set<string>() };
      entry.repeats ||= repeats;
      entry.sources.add(source);
      keys.set(key, entry);
    }
  }
  return {
    keys: [...keys]
      .map(([key, { repeats, sources }]) => ({ key, repeats, sources: [...sources].sort() }))
      .sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0)),
    files: searched,
    base,
  };
}
