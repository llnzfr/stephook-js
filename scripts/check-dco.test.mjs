import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { unsignedCommits } from './check-dco.mjs';

const AUTHOR = 'Ada <ada@example.com>';

let repo;

const git = (...args) =>
  execFileSync('git', args, {
    cwd: repo,
    encoding: 'utf8',
    env: {
      ...process.env,
      GIT_CONFIG_GLOBAL: '/dev/null',
      GIT_CONFIG_SYSTEM: '/dev/null',
      GIT_AUTHOR_NAME: 'Ada',
      GIT_AUTHOR_EMAIL: 'ada@example.com',
      GIT_COMMITTER_NAME: 'Ada',
      GIT_COMMITTER_EMAIL: 'ada@example.com',
    },
  }).trim();

const commit = (message) => {
  git('commit', '--allow-empty', '-m', message);
  return git('rev-parse', 'HEAD');
};

const DEPENDABOT = 'dependabot[bot] <49699333+dependabot[bot]@users.noreply.github.com>';

// The shape of a real Dependabot message, which has a YAML block before its trailers.
const DEPENDABOT_MESSAGE = `Bump zod from 4.0.0 to 4.0.1

Bumps [zod](https://github.com/colinhacks/zod) from 4.0.0 to 4.0.1.

---
updated-dependencies:
- dependency-name: zod
  dependency-type: direct:production
...

Signed-off-by: dependabot[bot] <support@github.com>`;

const subjects = (base) => unsignedCommits(base, 'HEAD', repo).map((c) => c.subject);

describe('unsignedCommits', () => {
  let base;

  beforeEach(() => {
    repo = mkdtempSync(join(tmpdir(), 'dco-'));
    git('init', '-b', 'main');
    base = commit('base');
  });

  afterEach(() => rmSync(repo, { recursive: true, force: true }));

  it('accepts a commit signed off by its author', () => {
    commit(`signed\n\nSigned-off-by: ${AUTHOR}`);
    expect(subjects(base)).toEqual([]);
  });

  it('reports a commit with no sign-off', () => {
    commit('unsigned');
    expect(subjects(base)).toEqual(['unsigned']);
  });

  it('reports a sign-off from somebody else', () => {
    commit('borrowed\n\nSigned-off-by: Bo <bo@example.com>');
    expect(subjects(base)).toEqual(['borrowed']);
  });

  it("accepts Dependabot's own sign-off", () => {
    git('commit', '--allow-empty', `--author=${DEPENDABOT}`, '-m', DEPENDABOT_MESSAGE);
    expect(subjects(base)).toEqual([]);
  });

  it("reports Dependabot's sign-off on somebody else's commit", () => {
    commit(DEPENDABOT_MESSAGE);
    expect(subjects(base)).toEqual(['Bump zod from 4.0.0 to 4.0.1']);
  });

  it('reports a Dependabot commit with no sign-off', () => {
    git('commit', '--allow-empty', `--author=${DEPENDABOT}`, '-m', 'unsigned bump');
    expect(subjects(base)).toEqual(['unsigned bump']);
  });

  it('checks every commit, not only the last', () => {
    commit('first');
    commit(`second\n\nSigned-off-by: ${AUTHOR}`);
    expect(subjects(base)).toEqual(['first']);
  });

  it('skips merge commits', () => {
    git('switch', '-c', 'side');
    commit(`side\n\nSigned-off-by: ${AUTHOR}`);
    git('switch', 'main');
    commit(`main\n\nSigned-off-by: ${AUTHOR}`);
    git('merge', '--no-ff', '-m', 'merge', 'side');
    expect(subjects(base)).toEqual([]);
  });
});
