import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Context } from '../src/context';
import type { CredentialStore } from '../src/credentials';
import { main } from '../src/main';

export interface Recorded {
  method: string;
  path: string;
  authorization: string | null;
  body: string | undefined;
}

export interface FakeSite {
  id: string;
  name: string;
  environments: { name: string; siteKey: string }[];
  bundle?: Record<string, unknown>;
  draft?: Record<string, unknown>;
}

/** StepHook's API as the CLI sees it, held in memory. Tokens: `shu_user` and `shs_<siteId>`. */
export class FakeStepHook {
  requests: Recorded[] = [];
  sites: FakeSite[] = [];
  role: 'admin' | 'editor' | 'viewer' = 'admin';
  /** What `/auth/device/token` answers, in turn, before it approves. */
  pending: string[] = ['authorization_pending'];
  deviceName: string | undefined;
  elements = new Map<string, { key: string; inLastReport: boolean }[]>();

  fetch: typeof fetch = async (input, init) => {
    const url = new URL(String(input));
    const headers = new Headers(init?.headers);
    const body = typeof init?.body === 'string' ? init.body : undefined;
    const method = init?.method ?? 'GET';
    this.requests.push({
      method,
      path: url.pathname + url.search,
      authorization: headers.get('authorization'),
      body,
    });
    return this.handle(method, url, headers.get('authorization'), body);
  };

  private json(status: number, value: unknown) {
    return new Response(JSON.stringify(value), {
      status,
      headers: { 'content-type': 'application/json' },
    });
  }

  private handle(method: string, url: URL, authorization: string | null, body?: string) {
    const path = url.pathname;
    if (path === '/auth/device/code' && method === 'POST') {
      this.deviceName = new URLSearchParams(body).get('device_name') ?? undefined;
      return this.json(200, {
        device_code: 'device-secret',
        user_code: 'BCDF-GHJK',
        verification_uri: `${url.origin}/auth/device`,
        verification_uri_complete: `${url.origin}/auth/device?user_code=BCDF-GHJK`,
        expires_in: 600,
        interval: 5,
      });
    }
    if (path === '/auth/device/token' && method === 'POST') {
      const next = this.pending.shift();
      if (next) return this.json(400, { error: next });
      return this.json(200, { access_token: 'shu_user', token_type: 'Bearer', expires_in: 100 });
    }
    if (!path.startsWith('/api/v1/')) return this.json(404, { code: 'not_found', message: 'No' });
    const token = authorization?.replace(/^Bearer /, '');
    const siteToken = token?.startsWith('shs_') ? token.slice(4) : undefined;
    if (token !== 'shu_user' && !this.sites.some((s) => s.id === siteToken)) {
      return this.json(401, { code: 'unauthorized', message: 'Not signed in' });
    }
    const route = path.slice('/api/v1'.length);
    const organization = {
      id: 'org_1',
      name: 'Acme',
      region: 'us1',
      plan: 'free',
      limits: { members: 1, sites: 3, journeysPerSite: 20 },
    };
    if (route === '/me') {
      return this.json(200, {
        principal: siteToken
          ? {
              credential: 'site_token',
              tokenId: 't1',
              organizationId: 'org_1',
              siteId: siteToken,
              scope: 'register',
              role: 'viewer',
            }
          : { credential: 'user_token', userId: 'u1', organizationId: 'org_1', role: this.role },
        permissions: ['read'],
        organization,
      });
    }
    const visible = siteToken ? this.sites.filter((s) => s.id === siteToken) : this.sites;
    if (route === '/sites' && method === 'GET') {
      return this.json(200, { sites: visible.map(({ id, name }) => ({ id, name })) });
    }
    if (route === '/sites' && method === 'POST') {
      const { name, allowedHosts } = JSON.parse(body ?? '{}') as {
        name: string;
        allowedHosts?: string[];
      };
      const site: FakeSite = {
        id: `site_${this.sites.length + 1}`,
        name,
        environments: [{ name: 'production', siteKey: `us1_new${this.sites.length + 1}` }],
      };
      this.sites.push(site);
      return this.json(201, {
        site: { id: site.id, name },
        environment: { ...site.environments[0], siteId: site.id, allowedHosts: allowedHosts ?? [] },
      });
    }
    const match = /^\/sites\/([^/]+)(\/.*)?$/.exec(route);
    const site = visible.find((s) => s.id === decodeURIComponent(match?.[1] ?? ''));
    if (!site) return this.json(404, { code: 'not_found', message: 'No such site' });
    const rest = match?.[2] ?? '';
    if (rest === '/environments') {
      return this.json(200, {
        environments: site.environments.map((env) => ({
          ...env,
          siteId: site.id,
          allowedHosts: [],
        })),
      });
    }
    const bundle = /^\/environments\/([^/]+)\/bundle$/.exec(rest);
    if (bundle && method === 'GET') {
      const content = url.searchParams.get('draft') ? site.draft : site.bundle;
      if (!content) {
        return this.json(404, {
          code: 'not_found',
          message: 'Nothing is published',
          issues: [
            { path: ['environment'], code: 'not_published', message: 'Nothing is published' },
          ],
        });
      }
      return this.json(200, content);
    }
    if (rest === '/elements' && method === 'PUT') {
      const report = JSON.parse(body ?? '{}') as { elements: { key: string }[] };
      const known = this.elements.get(site.id) ?? [];
      const keys = new Set(report.elements.map((e) => e.key));
      const added = [...keys].filter((key) => !known.some((e) => e.key === key));
      const missing = known.filter((e) => !keys.has(e.key)).map((e) => e.key);
      const seen = known.filter((e) => keys.has(e.key)).length;
      this.elements.set(site.id, [
        ...known.map((e) => ({ key: e.key, inLastReport: keys.has(e.key) })),
        ...added.map((key) => ({ key, inLastReport: true })),
      ]);
      return this.json(200, { added, seen, missing });
    }
    return this.json(404, { code: 'not_found', message: 'No such route' });
  }
}

export function memoryStore(): CredentialStore & { tokens: Map<string, string> } {
  const tokens = new Map<string, string>();
  return {
    tokens,
    get: async (origin) => tokens.get(origin),
    set: async (origin, token) => {
      tokens.set(origin, token);
      return 'file';
    },
    delete: async (origin) => tokens.delete(origin),
  };
}

export interface Run {
  code: number;
  out: string;
  err: string;
}

/** A context in a new empty folder, talking to `api`, with scripted answers to questions. */
export async function harness(api: FakeStepHook, options: { interactive?: boolean } = {}) {
  const cwd = await mkdtemp(join(tmpdir(), 'stephook-cli-'));
  const credentials = memoryStore();
  const env: Record<string, string | undefined> = {};
  const answers: string[] = [];
  const opened: string[] = [];
  const executed: { command: string; args: string[]; cwd: string }[] = [];
  let out = '';
  let err = '';
  const ctx: Context = {
    cwd,
    env,
    interactive: options.interactive ?? false,
    out: (line = '') => void (out += `${line}\n`),
    err: (line = '') => void (err += `${line}\n`),
    ask: async (question) => {
      out += question;
      const answer = answers.shift();
      if (answer === undefined) throw new Error(`No answer scripted for: ${question}`);
      out += `${answer}\n`;
      return answer;
    },
    fetch: api.fetch,
    open: (url) => void opened.push(url),
    sleep: async () => {},
    credentials,
    hostname: 'test-host',
    exec: async (command, args, cwd) => {
      executed.push({ command, args, cwd });
      return 0;
    },
  };
  const run = async (...argv: string[]): Promise<Run> => {
    out = '';
    err = '';
    const code = await main(ctx, argv, '0.0.0-test');
    return { code, out, err };
  };
  return { ctx, cwd, env, credentials, answers, opened, executed, run };
}

export const ORIGIN = 'https://app.stephook.com';
