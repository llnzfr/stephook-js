import { parseArgs, type ParseArgsConfig } from 'node:util';
import { describe } from './api';
import { logout, whoami } from './commands/account';
import { brief } from './commands/brief';
import { check } from './commands/check';
import { dev } from './commands/dev';
import { doctor } from './commands/doctor';
import { init } from './commands/init';
import { link } from './commands/link';
import { login } from './commands/login';
import { pull } from './commands/pull';
import { register } from './commands/register';
import { CliError, type Context } from './context';

interface Command {
  summary: string;
  usage: string;
  options?: ParseArgsConfig['options'];
  positionals?: number;
  run(
    ctx: Context,
    values: Record<string, unknown>,
    positionals: string[],
    version: string,
  ): Promise<void | number>;
}

/** Every command, in the order `stephook --help` lists them. */
export const COMMANDS: Record<string, Command> = {
  init: {
    summary: 'Install the SDK and write stephook.config.ts',
    usage: 'stephook init',
    run: (ctx) => init(ctx),
  },
  login: {
    summary: 'Sign in or sign up in your browser, and add your first site',
    usage: 'stephook login',
    run: (ctx) => login(ctx),
  },
  link: {
    summary: "Write a site's key into stephook.config.ts",
    usage: 'stephook link [site key] [--yes]',
    options: { yes: { type: 'boolean', short: 'y' } },
    positionals: 1,
    run: (ctx, values, [siteKey]) => link(ctx, { siteKey, yes: values.yes as boolean | undefined }),
  },
  pull: {
    summary: "Write the site's published journeys to .stephook/bundle.json",
    usage: 'stephook pull [--drafts]',
    options: { drafts: { type: 'boolean' } },
    run: (ctx, values) => pull(ctx, { drafts: values.drafts as boolean | undefined }),
  },
  register: {
    summary: "Report the repository's marker keys to the linked site",
    usage: 'stephook register [--dry-run]',
    options: { 'dry-run': { type: 'boolean' } },
    run: (ctx, values) => register(ctx, { dryRun: values['dry-run'] as boolean | undefined }),
  },
  check: {
    summary: 'Check the pulled journeys against the markers in your code',
    usage: 'stephook check [--file <path>] [--format text|json|sarif|prompt]',
    options: { file: { type: 'string' }, format: { type: 'string' } },
    run: (ctx, values, _positionals, version) =>
      check(ctx, {
        file: values.file as string | undefined,
        format: values.format as string | undefined,
        version,
      }),
  },
  dev: {
    summary: 'Serve the pulled journeys and briefs on this machine',
    usage: 'stephook dev [--file <path>] [--port <number>] [--host <host>]',
    options: { file: { type: 'string' }, port: { type: 'string' }, host: { type: 'string' } },
    run: (ctx, values) =>
      dev(ctx, {
        file: values.file as string | undefined,
        port: values.port as string | undefined,
        host: values.host as string | undefined,
      }),
  },
  brief: {
    summary: 'Print a brief as the site serves it, or list the briefs',
    usage: 'stephook brief [slug] [--file <path>] [--host <host>]',
    options: { file: { type: 'string' }, host: { type: 'string' } },
    positionals: 1,
    run: (ctx, values, [slug]) =>
      brief(ctx, {
        slug,
        file: values.file as string | undefined,
        host: values.host as string | undefined,
      }),
  },
  doctor: {
    summary: 'Show what is set up, for you or an issue report',
    usage: 'stephook doctor [--url <site>]',
    options: { url: { type: 'string' } },
    run: (ctx, values, _positionals, version) =>
      doctor(ctx, version, values.url as string | undefined),
  },
  whoami: {
    summary: 'Show who the CLI acts as',
    usage: 'stephook whoami',
    run: (ctx) => whoami(ctx),
  },
  logout: {
    summary: 'Remove the token saved by stephook login',
    usage: 'stephook logout',
    run: (ctx) => logout(ctx),
  },
};

function help(ctx: Context, version: string) {
  ctx.out(`stephook ${version}`);
  ctx.out();
  ctx.out('Usage: stephook <command> [options]');
  ctx.out();
  const width = Math.max(...Object.keys(COMMANDS).map((name) => name.length));
  for (const [name, command] of Object.entries(COMMANDS)) {
    ctx.out(`  ${name.padEnd(width)}  ${command.summary}`);
  }
  ctx.out();
  ctx.out('Journeys are written in the StepHook dashboard. Nothing here uploads one.');
  ctx.out('Run `stephook <command> --help` for a command, or see https://docs.stephook.com/cli/.');
}

/** Runs one command line and returns the exit code. */
export async function main(ctx: Context, argv: string[], version: string): Promise<number> {
  const [name, ...rest] = argv;
  if (!name || name === '--help' || name === '-h' || name === 'help') {
    help(ctx, version);
    return 0;
  }
  if (name === '--version' || name === '-v') {
    ctx.out(version);
    return 0;
  }
  const command = COMMANDS[name];
  if (!command) {
    ctx.err(`Unknown command: ${name}. Run \`stephook --help\` for the list.`);
    return 2;
  }
  let parsed: { values: Record<string, unknown>; positionals: string[] };
  try {
    parsed = parseArgs({
      args: rest,
      options: { ...command.options, help: { type: 'boolean', short: 'h' } },
      allowPositionals: true,
      strict: true,
    });
  } catch (error) {
    ctx.err(`${(error as Error).message}\nUsage: ${command.usage}`);
    return 2;
  }
  if (parsed.values.help) {
    ctx.out(`${command.summary}.`);
    ctx.out(`Usage: ${command.usage}`);
    return 0;
  }
  if (parsed.positionals.length > (command.positionals ?? 0)) {
    ctx.err(`Too many arguments.\nUsage: ${command.usage}`);
    return 2;
  }
  try {
    return (await command.run(ctx, parsed.values, parsed.positionals, version)) ?? 0;
  } catch (error) {
    if (error instanceof CliError) {
      ctx.err(describe(error));
      return error.exitCode;
    }
    throw error;
  }
}
