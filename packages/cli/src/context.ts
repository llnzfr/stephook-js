import type { CredentialStore } from './credentials';

/**
 * Everything a command touches outside its own code. The real one is made in `cli.ts`; tests pass
 * their own, so a command can be run end to end against a fake API with no terminal.
 */
export interface Context {
  cwd: string;
  env: Record<string, string | undefined>;
  /** True when a person can answer a question. False in CI and when input is piped. */
  interactive: boolean;
  out(line?: string): void;
  err(line?: string): void;
  /** Asks a question and returns the trimmed answer. Only called when `interactive` is true. */
  ask(question: string): Promise<string>;
  fetch: typeof fetch;
  /** Opens an address in the person's browser. Best effort: a failure is ignored. */
  open(url: string): void;
  sleep(ms: number): Promise<void>;
  credentials: CredentialStore;
  hostname: string;
  /** Runs a program in `cwd` with the terminal's input and output, and returns its exit code. */
  exec(command: string, args: string[], cwd: string): Promise<number>;
}

/** A failure the person can act on. The message is printed as it is, with no stack. */
export class CliError extends Error {
  constructor(
    message: string,
    readonly exitCode = 1,
  ) {
    super(message);
  }
}

/** Asks a yes-or-no question. An empty answer is no. */
export async function confirm(ctx: Context, question: string): Promise<boolean> {
  const answer = (await ctx.ask(`${question} (y/N) `)).toLowerCase();
  return answer === 'y' || answer === 'yes';
}
