// Fails when a pull request changes a published package's source or schema without touching the
// docs, unless it carries the `no-docs-needed` label.
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export const OPT_OUT_LABEL = 'no-docs-needed';

const PUBLIC = /^packages\/[^/]+\/(src|schema)\//;
const TEST = /(^|\/)(test|tests|__tests__)\/|\.(test|spec)\.[cm]?[jt]sx?$/;
const DOCS = /^apps\/docs\/src\/(content\/docs|samples)\//;

/** The changed files that are part of a package's public surface. */
export function publicChanges(files) {
  return files.filter((file) => PUBLIC.test(file) && !TEST.test(file));
}

/** Whether the change needs docs it doesn't have. */
export function missingDocs(files, labels = []) {
  const changed = publicChanges(files);
  if (!changed.length || labels.includes(OPT_OUT_LABEL)) return [];
  return files.some((file) => DOCS.test(file)) ? [] : changed;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [base, head] = process.argv.slice(2);
  if (!base || !head) {
    console.error('Usage: node scripts/check-docs.mjs <base> <head>  (labels in $LABELS, as JSON)');
    process.exit(2);
  }
  const files = execFileSync('git', ['diff', '--name-only', `${base}...${head}`], {
    encoding: 'utf8',
  })
    .split('\n')
    .filter(Boolean);
  const labels = JSON.parse(process.env.LABELS || '[]');
  const missing = missingDocs(files, labels);
  if (missing.length) {
    console.error('This change touches a package without touching the docs:\n');
    for (const file of missing) console.error(`  ${file}`);
    console.error(
      `\nUpdate a page or sample in apps/docs, or add the "${OPT_OUT_LABEL}" label if no reader\nwould notice the change.`,
    );
    process.exit(1);
  }
}
