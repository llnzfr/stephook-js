// Fails when a pull request removes or changes a public export without a changeset that bumps
// the package far enough (RELEASING.md): a minor bump while the package is 0.x, a major one after.
// It also fails a major bump of a 0.x package, which would release 1.0 by accident.
// The API report in `packages/*/etc/` is what shows the change, so a removed line is a breaking
// change. A changed signature counts too, because the report can't say whether it stays compatible.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const RANK = { patch: 1, minor: 2, major: 3 };

// Report lines that say nothing about the API.
const NOISE =
  /^\s*(\/\/ (Warnings were encountered|Warning:|\(No @packageDocumentation)|\/\/ @public|\/\/ @beta)|^\s*$/;

/** The report lines that are in `before` and not in `after`: removed or changed API. */
export function removedApi(before, after) {
  const remaining = new Map();
  for (const line of after.split(/\r?\n/)) remaining.set(line, (remaining.get(line) ?? 0) + 1);
  const removed = [];
  for (const line of before.split(/\r?\n/)) {
    const count = remaining.get(line) ?? 0;
    if (count > 0) remaining.set(line, count - 1);
    else if (!NOISE.test(line) && !line.startsWith('## API Report')) removed.push(line.trim());
  }
  return removed;
}

/** The smallest bump that allows a breaking change to a package at `version`. */
export function requiredBump(version) {
  return /^0\./.test(version) ? 'minor' : 'major';
}

/** The `{ package: bump }` pairs in a changeset file's front matter. */
export function parseChangeset(text) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  const bumps = {};
  if (!match) return bumps;
  for (const line of match[1].split(/\r?\n/)) {
    const pair = /^\s*['"]?([^'":]+)['"]?\s*:\s*(patch|minor|major)\s*$/.exec(line);
    if (pair) bumps[pair[1]] = pair[2];
  }
  return bumps;
}

/**
 * The problems in a change. `packages` lists `{ name, version, removed }` for each package, and
 * `changesets` the text of each changeset the change adds.
 */
export function problems(packages, changesets) {
  const best = {};
  for (const text of changesets) {
    for (const [name, bump] of Object.entries(parseChangeset(text))) {
      if (!best[name] || RANK[bump] > RANK[best[name]]) best[name] = bump;
    }
  }
  const found = [];
  for (const { name, version, removed } of packages) {
    // While a package is 0.x it is a prerelease: a breaking change is a minor bump, never a major.
    if (requiredBump(version) === 'minor' && best[name] === 'major') {
      found.push(
        `${name} is at ${version}, still a prerelease, but a changeset bumps it to a major version. ` +
          'Use a minor bump for a breaking change (RELEASING.md). The 1.0 release is a separate decision.',
      );
    }
    if (removed.length === 0) continue;
    const needed = requiredBump(version);
    if (best[name] && RANK[best[name]] >= RANK[needed]) continue;
    found.push(
      `${name} ${best[name] ? `has a ${best[name]} changeset` : 'has no changeset'}, but the API report ` +
        `loses these lines, which is a breaking change and needs a ${needed} bump (RELEASING.md):\n` +
        removed.map((line) => `    ${line}`).join('\n'),
    );
  }
  return found;
}

function git(args, cwd) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
}

function main() {
  const base = process.argv[2];
  if (!base) {
    console.error('Usage: node scripts/check-api-bump.mjs <base ref>');
    process.exit(2);
  }
  const root = process.cwd();
  const changed = git(['diff', '--name-only', '--diff-filter=AM', `${base}...HEAD`], root)
    .split('\n')
    .filter(Boolean);
  const changesets = changed
    .filter((file) => /^\.changeset\/(?!README).+\.md$/.test(file))
    .map((file) => readFileSync(join(root, file), 'utf8'));

  const packages = [];
  for (const dir of readdirSync(join(root, 'packages'))) {
    const manifest = join(root, 'packages', dir, 'package.json');
    if (!existsSync(manifest)) continue;
    const { name, version, private: isPrivate } = JSON.parse(readFileSync(manifest, 'utf8'));
    if (isPrivate) continue;
    const reports = git(
      ['diff', '--name-only', `${base}...HEAD`, '--', `packages/${dir}/etc/`],
      root,
    )
      .split('\n')
      .filter((file) => file.endsWith('.api.md'));
    const removed = [];
    for (const file of reports) {
      let before = '';
      try {
        before = git(['show', `${base}:${file}`], root);
      } catch {
        // A new report has nothing to lose.
      }
      const after = existsSync(join(root, file)) ? readFileSync(join(root, file), 'utf8') : '';
      removed.push(...removedApi(before, after));
    }
    packages.push({ name, version, removed });
  }

  const found = problems(packages, changesets);
  if (found.length > 0) {
    console.error(found.join('\n\n'));
    console.error('\nAdd a changeset with `pnpm changeset` that bumps the package far enough.');
    process.exit(1);
  }
  console.log('The API changes match their changesets.');
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main();
