// Creates or updates the repository labels listed in .github/labels.yml. Needs the gh CLI,
// signed in with access to the repository. Safe to run again.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const REPO = 'stephook/stephook-js';

/** Parses the flat `- key: value` list in labels.yml. */
export function parseLabels(text) {
  const labels = [];
  for (const line of text.split('\n')) {
    const item = line.match(/^- name: (.+)$/);
    const field = line.match(/^ {2}(color|description): (.+)$/);
    if (item) labels.push({ name: item[1] });
    else if (field && labels.length > 0) labels.at(-1)[field[1]] = field[2];
  }
  return labels;
}

function gh(args) {
  return execFileSync('gh', ['api', ...args], { encoding: 'utf8' });
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  const labels = parseLabels(readFileSync('.github/labels.yml', 'utf8'));
  for (const { name, color, description } of labels) {
    const fields = ['-f', `color=${color}`, '-f', `description=${description}`];
    try {
      gh(['-X', 'PATCH', `repos/${REPO}/labels/${encodeURIComponent(name)}`, ...fields]);
    } catch {
      gh(['-X', 'POST', `repos/${REPO}/labels`, '-f', `name=${name}`, ...fields]);
    }
    console.log(`synced ${name}`);
  }
}
