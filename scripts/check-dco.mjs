// Fails when a commit lacks a Signed-off-by line from its author or committer
// (Developer Certificate of Origin, https://developercertificate.org).
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

// Separators that can't appear in a name, an email or a trailer.
const FIELD = '\x1f';
const RECORD = '\x1e';
const FORMAT = [
  '%H',
  '%ae',
  '%ce',
  '%s',
  '%(trailers:key=Signed-off-by,valueonly,separator=%x2C)',
].join('%x1f');

// Dependabot signs off as GitHub support, not with the address it commits from.
const DEPENDABOT = '49699333+dependabot[bot]@users.noreply.github.com';
const DEPENDABOT_SIGN_OFF = 'support@github.com';

/** The commits in `base..head` that nobody responsible for them signed off. */
export function unsignedCommits(base, head, cwd = process.cwd()) {
  // Merge commits bring in no changes of their own.
  const log = execFileSync(
    'git',
    ['log', '--no-merges', `--format=${FORMAT}%x1e`, `${base}..${head}`],
    { cwd, encoding: 'utf8' },
  );
  return log
    .split(RECORD)
    .map((record) => record.trim())
    .filter(Boolean)
    .map((record) => {
      const [sha, author, committer, subject, signoffs = ''] = record.split(FIELD);
      return { sha, author, committer, subject, signoffs };
    })
    .filter(({ author, committer, signoffs }) => {
      const signed = [...signoffs.matchAll(/<([^<>]+)>/g)].map((match) => match[1].toLowerCase());
      const accepted = [author, committer].map((email) => email.toLowerCase());
      if (author === DEPENDABOT) accepted.push(DEPENDABOT_SIGN_OFF);
      return !signed.some((email) => accepted.includes(email));
    });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [base, head] = process.argv.slice(2);
  if (!base || !head) {
    console.error('Usage: node scripts/check-dco.mjs <base> <head>');
    process.exit(2);
  }
  const unsigned = unsignedCommits(base, head);
  for (const { sha, subject } of unsigned) {
    console.error(`${sha.slice(0, 10)} is not signed off: ${subject}`);
  }
  if (unsigned.length) {
    console.error(`\nSign your commits off with: git rebase --signoff ${base.slice(0, 10)}`);
    process.exit(1);
  }
}
