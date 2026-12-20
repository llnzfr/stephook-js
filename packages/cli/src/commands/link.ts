import { relative } from 'node:path';
import { client, requireCredential, type Environment, type Me } from '../api';
import { isSiteKey, loadProject, writeSiteKey } from '../config';
import { CliError, confirm, type Context } from '../context';
import { sitesWithEnvironments } from '../site';

export interface LinkOptions {
  siteKey?: string | undefined;
  yes?: boolean | undefined;
}

/** Writes a site's key into `stephook.config.ts`, after asking. */
export async function link(ctx: Context, options: LinkOptions): Promise<void> {
  if (options.siteKey !== undefined && !isSiteKey(options.siteKey)) {
    throw new CliError(`Not a site key: ${options.siteKey}`, 2);
  }
  const api = client(ctx, await requireCredential(ctx));
  const me = await api.get<Me>('/me');
  const choices = (await sitesWithEnvironments(api, me)).flatMap(({ site, environments }) =>
    environments.map((environment) => ({ name: site.name, environment })),
  );

  let chosen: { name?: string | undefined; environment: Environment } | undefined;
  if (options.siteKey) {
    chosen = choices.find((choice) => choice.environment.siteKey === options.siteKey);
    if (!chosen) throw new CliError(`None of your sites has the key ${options.siteKey}.`);
  } else if (choices.length === 1) {
    chosen = choices[0];
  } else if (choices.length === 0) {
    throw new CliError('Your organization has no site yet. Add one in the dashboard first.');
  } else if (!ctx.interactive) {
    throw new CliError('You have more than one site. Name one: `stephook link <site key>`.', 2);
  } else {
    choices.forEach((choice, index) => {
      const label = `${choice.name ?? 'Site'} (${choice.environment.name})`;
      ctx.out(`  ${index + 1}. ${label}  ${choice.environment.siteKey}`);
    });
    const answer = Number(await ctx.ask(`Which site? (1-${choices.length}) `));
    chosen = choices[answer - 1];
    if (!chosen) throw new CliError('No site chosen.');
  }

  if (!chosen) throw new CliError('No site chosen.');
  const siteKey = chosen.environment.siteKey;
  const project = await loadProject(ctx.cwd);
  const file = relative(ctx.cwd, project.configPath ?? `${project.root}/stephook.config.ts`);
  if (project.config.siteKey === siteKey) {
    ctx.out(`Already linked: ${file} has ${siteKey}.`);
    return;
  }
  if (!options.yes) {
    if (!ctx.interactive) {
      throw new CliError(`This writes ${siteKey} to ${file}. Pass --yes to allow it.`, 2);
    }
    const what = project.configPath ? `Set siteKey in ${file}` : `Create ${file}`;
    if (!(await confirm(ctx, `${what} to ${siteKey}?`))) {
      ctx.out('Nothing was written.');
      return;
    }
  }
  await writeSiteKey(project, siteKey);
  ctx.out(
    `Linked ${chosen.name ?? 'the site'} (${chosen.environment.name}): ${file} has ${siteKey}.`,
  );
}
