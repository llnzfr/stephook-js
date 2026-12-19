// Writes one docs page per published package from its CHANGELOG.md. Runs before the docs build,
// dev server and type check. The pages are generated, so they are not committed.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { changelogPage } from './changelog.mjs';

const packages = fileURLToPath(new URL('../../../packages/', import.meta.url));
const out = fileURLToPath(new URL('../src/content/docs/changelog/packages/', import.meta.url));

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

for (const dir of readdirSync(packages)) {
  const manifest = JSON.parse(readFileSync(`${packages}${dir}/package.json`, 'utf8'));
  if (manifest.private) continue;
  const file = `${packages}${dir}/CHANGELOG.md`;
  const changelog = existsSync(file) ? readFileSync(file, 'utf8') : undefined;
  writeFileSync(`${out}${dir}.md`, changelogPage(manifest.name, changelog));
}
