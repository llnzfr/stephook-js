// Turns a package's CHANGELOG.md (written by Changesets) into a docs page.

/** The page for one package: a title in the front matter, then the changelog without its own title. */
export function changelogPage(name, changelog) {
  const body = changelog?.replace(/^# .*\n+/, '').trim();
  const entries = body ? body : 'Nothing is released yet.';
  return `---\ntitle: ${JSON.stringify(name)}\ndescription: What changed in each release of ${name}.\n---\n\n${entries}\n`;
}
