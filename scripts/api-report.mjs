// Checks or updates the API Extractor reports of the package in the current directory.
//
//   node ../../scripts/api-report.mjs            fails if the public API differs from `etc/`
//   node ../../scripts/api-report.mjs --update   rewrites `etc/` from the build in `dist/`
//
// TypeScript writes the members of a literal union such as ("a" | "b")[] in the order its checker
// met them, and that order changes from one build to the next. The reports are compared with each
// such union sorted, and likewise each run of one-line object members (property order means
// nothing to a type), so only a real change to the API fails.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const UNION = /\(((?:"[^"]*"(?: \| )?)+)\)\[\]/g;

// A one-line member of an object type: a property, a quoted property or an index signature.
const MEMBER = /^(\s+)(\[x: .+\]|"[^"]+"|\w+)\??: .*;$/;

/** Sorts each run of one-line members at the same indent. Their order carries no meaning. */
function sortMembers(report) {
  const out = [];
  let run = [];
  let indent = '';
  const flush = () => {
    out.push(...run.sort());
    run = [];
  };
  for (const line of report.split('\n')) {
    const member = MEMBER.exec(line);
    if (member && (run.length === 0 || member[1] === indent)) {
      indent = member[1];
      run.push(line);
    } else {
      flush();
      if (member) {
        indent = member[1];
        run.push(line);
      } else out.push(line);
    }
  }
  flush();
  return out.join('\n');
}

/** The report with every order-dependent part in sorted order. */
export function normalise(report) {
  // API Extractor writes Windows line endings.
  const unions = report.replace(/\r\n/g, '\n').replace(UNION, (_, members) => {
    const sorted = members.split(' | ').sort();
    return `(${sorted.join(' | ')})[]`;
  });
  return sortMembers(unions);
}

/** The lines only in `expected` (`-`) and only in `actual` (`+`), for the failure message. */
export function differences(expected, actual) {
  const before = expected.split('\n');
  const after = actual.split('\n');
  const gone = new Set(before);
  const added = new Set(after);
  return [
    ...before.filter((line) => !added.has(line)).map((line) => `- ${line}`),
    ...after.filter((line) => !gone.has(line)).map((line) => `+ ${line}`),
  ];
}

/** Runs API Extractor, which writes the report it built to `temp/`. Its own verdict is ignored. */
function build(config) {
  const result = spawnSync('pnpm', ['exec', 'api-extractor', 'run', '-c', config], {
    encoding: 'utf8',
  });
  return result;
}

function reportName(config) {
  const settings = JSON.parse(readFileSync(config, 'utf8'));
  const unscoped = JSON.parse(readFileSync('package.json', 'utf8')).name.replace(/^@[^/]+\//, '');
  return settings.apiReport?.reportFileName ?? `${unscoped}.api.md`;
}

function main() {
  const update = process.argv.includes('--update');
  const configs = readdirSync('.').filter((file) => /^api-extractor(\..+)?\.json$/.test(file));
  const failures = [];
  for (const config of configs) {
    const name = reportName(config);
    const result = build(config);
    if (!existsSync(`temp/${name}`)) {
      process.stderr.write(result.stdout + result.stderr);
      process.exit(1);
    }
    const built = normalise(readFileSync(`temp/${name}`, 'utf8'));
    if (update) {
      mkdirSync('etc', { recursive: true });
      writeFileSync(`etc/${name}`, built);
      continue;
    }
    const committed = existsSync(`etc/${name}`) ? readFileSync(`etc/${name}`, 'utf8') : '';
    const diff = differences(normalise(committed), built);
    if (diff.length > 0) {
      failures.push(
        `${name}: the public API changed (` -
          ` is committed, ` +
          ` is built).\n${diff.slice(0, 30).join('\n')}`,
      );
    }
  }
  if (failures.length > 0) {
    console.error(failures.join('\n\n'));
    console.error(
      '\nIf the change is intended, run `pnpm build && pnpm update:api` and commit etc/.',
    );
    process.exit(1);
  }
  if (!update) console.log('The public API matches its reports.');
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main();
