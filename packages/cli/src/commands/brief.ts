import { briefSite, localBrief } from '../briefs';
import { bundleFile, loadBundle } from '../bundle-file';
import { loadProject } from '../config';
import { CliError, type Context } from '../context';

export interface BriefOptions {
  slug?: string | undefined;
  file?: string | undefined;
  host?: string | undefined;
}

/**
 * Prints one brief as the site would serve it, written from the pulled file. With no slug, lists
 * the briefs. Reads only: it makes no request.
 */
export async function brief(ctx: Context, options: BriefOptions): Promise<number> {
  const project = await loadProject(ctx.cwd);
  const path = bundleFile(
    ctx,
    project,
    options.file,
    'No briefs to show yet. Run `stephook pull` (or `stephook pull --drafts`), or pass --file.',
  );
  const bundle = await loadBundle(ctx, path);
  if (options.slug === undefined) {
    if (bundle.briefs.length === 0) {
      ctx.out('The file has no briefs. Briefs are written in the StepHook dashboard.');
      return 0;
    }
    const width = Math.max(...bundle.briefs.map(({ slug }) => slug.length));
    for (const each of bundle.briefs) ctx.out(`${each.slug.padEnd(width)}  ${each.title}`);
    return 0;
  }
  const result = localBrief(bundle, options.slug, briefSite(bundle, options.host));
  switch (result.status) {
    case 'missing':
      throw new CliError(
        `No brief has the slug "${options.slug}". Run \`stephook brief\` for the list.`,
      );
    case 'empty':
      throw new CliError(
        `Every journey the brief "${options.slug}" names is stopped or switched off, so the site serves no brief there.`,
      );
    case 'invalid':
      ctx.err(`The brief "${options.slug}" can't be written:`);
      for (const error of result.errors) ctx.err(`  ${error.message} (${error.rule})`);
      return 1;
    case 'ok':
      ctx.out(result.markdown.replace(/\n$/, ''));
      return 0;
  }
}
