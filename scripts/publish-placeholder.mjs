#!/usr/bin/env node
// Publishes an empty 0.0.0 placeholder of each package so npm lets you add a trusted publisher.
// Dry run by default. Pass --publish to really publish. Run it yourself, with `npm login` done
// or a short-lived granular token in NPM_CONFIG_TOKEN. See RELEASING.md.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const names = ['@stephook/protocol', '@stephook/sdk'];
const publish = process.argv.includes('--publish');

for (const name of names) {
  const dir = mkdtempSync(join(tmpdir(), 'stephook-placeholder-'));
  writeFileSync(
    join(dir, 'package.json'),
    JSON.stringify(
      {
        name,
        version: '0.0.0',
        description: 'Placeholder. The first real release is published from CI.',
        license: 'Apache-2.0',
        repository: { type: 'git', url: 'git+https://github.com/stephook/stephook-js.git' },
      },
      null,
      2,
    ),
  );
  const args = ['publish', '--access', 'public', ...(publish ? [] : ['--dry-run'])];
  console.log(`${publish ? 'Publishing' : 'Dry run for'} ${name}@0.0.0`);
  execFileSync('npm', args, { cwd: dir, stdio: 'inherit' });
}
