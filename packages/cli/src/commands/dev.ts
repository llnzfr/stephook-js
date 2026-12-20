import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { isAbsolute, join, relative } from 'node:path';
import { loadProject } from '../config';
import { CliError, type Context } from '../context';
import { BUNDLE_FILE, PULL_DIR } from './pull';

export const DEFAULT_PORT = 4319;
export const BUNDLE_PATH = '/bundle.json';

/** `localhost`, `*.localhost`, `127.0.0.0/8` and `::1`, as the SDK counts them. */
export function isLoopbackOrigin(origin: string): boolean {
  let host: string;
  try {
    host = new URL(origin).hostname;
  } catch {
    return false;
  }
  return (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    /^127(\.\d{1,3}){3}$/.test(host) ||
    host === '[::1]'
  );
}

/**
 * The pulled file as the SDK reads a bundle: a draft has release number 0 and no publish time, so
 * those are filled in. The content is served as it is.
 */
export function asLocalBundle(raw: unknown): unknown {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return raw;
  const bundle: Record<string, unknown> = { ...(raw as Record<string, unknown>) };
  delete bundle.draft;
  if (typeof bundle.version !== 'number' || bundle.version < 1) bundle.version = 1;
  if (typeof bundle.publishedAt !== 'string') bundle.publishedAt = new Date().toISOString();
  return bundle;
}

export interface DevServer {
  url: string;
  close(): Promise<void>;
}

/**
 * Serves the file on this machine only, read again on each request so a new pull shows at once.
 * Only pages on this machine may read it.
 */
export function startDevServer(options: { file: string; port: number }): Promise<DevServer> {
  const respond = async (req: IncomingMessage, res: ServerResponse) => {
    const origin = req.headers.origin;
    if (origin && isLoopbackOrigin(origin)) {
      res.setHeader('access-control-allow-origin', origin);
    }
    res.setHeader('vary', 'Origin');
    res.setHeader('cache-control', 'no-store');
    const path = new URL(req.url ?? '/', 'http://localhost').pathname;
    if (req.method === 'OPTIONS') {
      res.writeHead(204, { 'access-control-allow-methods': 'GET' }).end();
      return;
    }
    if (req.method !== 'GET' || path !== BUNDLE_PATH) {
      res
        .writeHead(404, { 'content-type': 'text/plain' })
        .end(`Not found. The bundle is at ${BUNDLE_PATH}.\n`);
      return;
    }
    try {
      const bundle = asLocalBundle(JSON.parse(await readFile(options.file, 'utf8')));
      res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(bundle));
    } catch (error) {
      res
        .writeHead(500, { 'content-type': 'text/plain' })
        .end(`Could not read ${options.file}: ${(error as Error).message}\n`);
    }
  };
  const server = createServer((req, res) => void respond(req, res));
  return new Promise((resolve, reject) => {
    server.once('error', (error: NodeJS.ErrnoException) =>
      reject(
        error.code === 'EADDRINUSE'
          ? new CliError(`Port ${options.port} is in use. Pass another with --port.`)
          : error,
      ),
    );
    // On this machine only: nothing on the network can read it.
    server.listen(options.port, '127.0.0.1', () => {
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : options.port;
      resolve({
        url: `http://localhost:${port}${BUNDLE_PATH}`,
        close: () => new Promise((done) => server.close(() => done())),
      });
    });
  });
}

export interface DevOptions {
  file?: string | undefined;
  port?: string | undefined;
  /** Resolves when the server should stop. Ctrl+C by default. */
  until?: Promise<void>;
}

/** A local data source: serves the pulled file to the SDK on this machine. */
export async function dev(ctx: Context, options: DevOptions): Promise<void> {
  const port = options.port === undefined ? DEFAULT_PORT : Number(options.port);
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new CliError('--port is a number from 0 to 65535.', 2);
  }
  const project = await loadProject(ctx.cwd);
  const file = options.file
    ? isAbsolute(options.file)
      ? options.file
      : join(ctx.cwd, options.file)
    : join(project.root, PULL_DIR, BUNDLE_FILE);
  if (!existsSync(file)) {
    throw new CliError(
      options.file
        ? `No file at ${options.file}.`
        : 'Nothing to serve yet. Run `stephook pull` (or `stephook pull --drafts`), or pass --file.',
    );
  }
  const server = await startDevServer({ file, port });
  ctx.out(`Serving ${relative(ctx.cwd, file) || file} at ${server.url}`);
  ctx.out('');
  ctx.out('Point the SDK at it, on a page on this machine:');
  ctx.out(`  stephook.init({ bundleUrl: '${server.url}', debug: true })`);
  ctx.out('');
  ctx.out('Only pages on localhost can read it. Run `stephook pull` again to update it.');
  ctx.out('Press Ctrl+C to stop.');
  await (options.until ??
    new Promise<void>((resolve) => {
      process.once('SIGINT', () => resolve());
      process.once('SIGTERM', () => resolve());
    }));
  await server.close();
}
