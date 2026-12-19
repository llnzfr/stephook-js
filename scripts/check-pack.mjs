// Fails when a published package's tarball lacks LICENSE or NOTICE, or when a package's copy of
// either file differs from the root one (Apache-2.0 section 4(d)).
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export const REQUIRED = ['LICENSE', 'NOTICE'];

/** Returns the required files that are missing from a list of tarball paths. */
export function missingFiles(paths) {
  return REQUIRED.filter((name) => !paths.includes(name));
}

function packedPaths(dir) {
  const out = execFileSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], {
    cwd: dir,
    encoding: 'utf8',
  });
  return JSON.parse(out)[0].files.map((file) => file.path);
}

function main() {
  const root = process.cwd();
  const problems = [];
  for (const entry of readdirSync(join(root, 'packages'), { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const dir = join(root, 'packages', entry.name);
    const manifest = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
    if (manifest.private) continue;
    for (const name of missingFiles(packedPaths(dir))) {
      problems.push(`${manifest.name}: tarball is missing ${name}`);
    }
    for (const name of REQUIRED) {
      let copy;
      try {
        copy = readFileSync(join(dir, name), 'utf8');
      } catch {
        continue; // already reported as missing
      }
      if (copy !== readFileSync(join(root, name), 'utf8')) {
        problems.push(`${manifest.name}: ${name} differs from the root ${name}`);
      }
    }
  }
  if (problems.length > 0) {
    console.error(problems.join('\n'));
    process.exit(1);
  }
  console.log('Every published package ships LICENSE and NOTICE.');
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main();
