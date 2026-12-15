import type { Settings, SignedSettings } from '@stephook/protocol';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSettingsClient, isStopped, type SettingsOptions } from '../src/settings';
import type { SettingsPublicKey } from '../src/settings/keys';
import { createSettingsKeys, signSettings, type SettingsSigningKey } from '../src/settings/sign';
import { verifySettings } from '../src/settings/verify';

const SITE = 'sk_live_abc123';
const SAVED = `stephook:settings:${SITE}:production`;

let current: SettingsSigningKey[];
let next: SettingsSigningKey[];
let stranger: SettingsSigningKey[];
let publicKeys: SettingsPublicKey[];

beforeAll(async () => {
  const [a, b, c] = await Promise.all(['current', 'next', 'stranger'].map(createSettingsKeys));
  current = a!.signingKeys;
  next = b!.signingKeys;
  stranger = c!.signingKeys;
  publicKeys = [...a!.publicKeys, ...b!.publicKeys];
});

const settings = (version: number, rest: Partial<Settings> = {}): Settings => ({
  site: SITE,
  environment: 'production',
  version,
  publishedAt: '2026-12-14T12:00:00Z',
  journeys: {},
  ...rest,
});
const sign = (file: unknown, keys = current) => signSettings(JSON.stringify(file), keys);

const fetched = vi.fn<typeof fetch>();
const serve = (body: unknown) =>
  fetched.mockImplementation(async () => new Response(JSON.stringify(body)));

/** Changes the first byte. */
const flip = (text: string) => (text[0] === 'A' ? 'B' : 'A') + text.slice(1);

/** The copy that an earlier page saved. */
const saved = () => JSON.parse(localStorage.getItem(SAVED) ?? 'null') as Settings | null;
const save = (file: Settings) => localStorage.setItem(SAVED, JSON.stringify(file));

function client(options: SettingsOptions = {}) {
  const onRejected = vi.fn();
  const made = createSettingsClient({ siteKey: SITE, publicKeys, onRejected, ...options });
  return Object.assign(made, { onRejected });
}

beforeEach(() => {
  const items = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  });
  vi.stubGlobal('fetch', fetched);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  fetched.mockReset();
});

describe('where settings come from', () => {
  it('applies a signed file and saves it', async () => {
    serve(await sign(settings(2)));
    const it = client();
    expect([it.source, it.version, it.get()]).toEqual(['defaults', undefined, undefined]);
    await it.refresh();
    expect(fetched.mock.calls[0]![0]).toBe(
      `https://cdn.stephook.com/settings/${SITE}/production.json`,
    );
    expect([it.source, it.version]).toEqual(['stephook', 2]);
    expect(saved()).toEqual(settings(2));
    expect(it.onRejected).not.toHaveBeenCalled();
  });

  it('starts with the saved copy at once, and keeps it when offline', async () => {
    save(settings(3));
    fetched.mockRejectedValue(new TypeError('offline'));
    const it = client();
    expect([it.source, it.version]).toEqual(['saved', 3]);
    await it.refresh();
    expect([it.source, it.version]).toEqual(['saved', 3]);
    expect(it.onRejected).not.toHaveBeenCalled();
  });

  it('uses the defaults in code when offline with no saved copy', async () => {
    fetched.mockRejectedValue(new TypeError('offline'));
    const it = client();
    await it.refresh();
    expect([it.source, it.get()]).toEqual(['defaults', undefined]);
  });

  it('gives up on an error response, and passes a signal to stop a slow one', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    fetched.mockResolvedValue(new Response('', { status: 503 }));
    const it = client();
    await it.refresh();
    expect(timeout).toHaveBeenCalledWith(3000);
    expect(fetched.mock.calls[0]![1]?.signal).toBe(timeout.mock.results[0]!.value);
    expect(it.source).toBe('defaults');
    expect(it.onRejected).not.toHaveBeenCalled();
  });

  it.each(['{', JSON.stringify(settings(3, { site: 'sk_other' })), '{"version":1}'])(
    'ignores a saved copy it cannot use: %s',
    (text) => {
      localStorage.setItem(SAVED, text);
      expect(client().source).toBe('defaults');
    },
  );

  it('works with storage blocked', async () => {
    vi.stubGlobal('localStorage', undefined);
    serve(await sign(settings(1)));
    const it = client();
    await it.refresh();
    expect(it.source).toBe('stephook');
  });

  it('asks for nothing without a site key or a URL', async () => {
    const it = client({ siteKey: undefined });
    await it.refresh();
    expect(fetched).not.toHaveBeenCalled();
    expect(it.source).toBe('defaults');
  });

  it('shares one request between refreshes at the same time', async () => {
    serve(await sign(settings(1)));
    const it = client();
    await Promise.all([it.refresh(), it.refresh()]);
    expect(fetched).toHaveBeenCalledTimes(1);
  });
});

describe('a file it rejects', () => {
  const changed = (file: SignedSettings, alg: string, change: (sig: string) => string) => ({
    ...file,
    signatures: file.signatures.map((each) =>
      each.alg === alg ? { ...each, sig: change(each.sig) } : each,
    ),
  });
  const without = (file: SignedSettings, alg: string) => ({
    ...file,
    signatures: file.signatures.filter((each) => each.alg !== alg),
  });

  const cases: [string, string, () => Promise<unknown>][] = [
    [
      'edited by one byte',
      'bad_signature',
      async () => {
        const file = await sign(settings(9));
        const other = await sign(settings(8));
        return { ...file, payload: other.payload };
      },
    ],
    ['signed by an unknown key', 'unknown_key', () => sign(settings(9), stranger)],
    ['for another site', 'wrong_site', () => sign(settings(9, { site: 'sk_other' }))],
    ['for another environment', 'wrong_site', () => sign(settings(9, { environment: 'staging' }))],
    ['with a lower version', 'rollback', () => sign(settings(4))],
    ['of the wrong shape', 'bad_shape', () => sign(settings(9, { journeys: [] as never }))],
    ['not signed at all', 'bad_shape', async () => settings(9)],
    [
      'with another algorithm',
      'unknown_alg',
      async () => {
        const file = await sign(settings(9));
        return { ...file, signatures: [...file.signatures, { alg: 'none', kid: 'x', sig: '' }] };
      },
    ],
    ...['ES256', 'ML-DSA-65'].flatMap((alg): [string, string, () => Promise<unknown>][] => [
      [`without ${alg}`, 'bad_signature', async () => without(await sign(settings(9)), alg)],
      [
        `with a broken ${alg}`,
        'bad_signature',
        async () => changed(await sign(settings(9)), alg, flip),
      ],
      [
        `with a short ${alg}`,
        'bad_signature',
        async () => changed(await sign(settings(9)), alg, (sig) => sig.slice(0, 40)),
      ],
      [
        `with ${alg} twice and not the other`,
        'bad_signature',
        async () => {
          const file = await sign(settings(9));
          const one = file.signatures.find((each) => each.alg === alg)!;
          return { ...file, signatures: [one, one] };
        },
      ],
    ]),
  ];

  it.each(cases)('%s: %s', async (_, reason, make) => {
    save(settings(5));
    serve(await make());
    const it = client();
    const listener = vi.fn();
    it.subscribe(listener);
    await it.refresh();
    await it.refresh();
    expect(it.onRejected.mock.calls).toEqual([[reason]]);
    expect([it.source, it.version, saved()?.version]).toEqual(['saved', 5, 5]);
    expect(listener).not.toHaveBeenCalled();
  });

  it('when the browser cannot check it', async () => {
    serve(await sign(settings(9)));
    vi.stubGlobal('crypto', {});
    const it = client();
    await it.refresh();
    expect(it.onRejected.mock.calls).toEqual([['unverifiable']]);
    expect(it.source).toBe('defaults');
  });

  it('when another tab has saved a later one', async () => {
    serve(await sign(settings(6)));
    const it = client();
    save(settings(7));
    await it.refresh();
    expect(it.onRejected.mock.calls).toEqual([['rollback']]);
  });

  it("whatever `verify` says, if it is StepHook's", async () => {
    serve(settings(9));
    const it = client({ verify: false });
    await it.refresh();
    expect(it.onRejected.mock.calls).toEqual([['bad_shape']]);
  });

  it("by StepHook's own keys, until there are any", async () => {
    serve(await sign(settings(9)));
    const it = client({ publicKeys: undefined });
    await it.refresh();
    expect(it.onRejected.mock.calls).toEqual([['unknown_key']]);
  });
});

describe('signatures', () => {
  it('accepts the next keys', async () => {
    serve(await sign(settings(1), next));
    const it = client();
    await it.refresh();
    expect(it.version).toBe(1);
  });

  it('signs with both algorithms or not at all', async () => {
    await expect(signSettings('{}', current.slice(0, 1))).rejects.toThrow('ES256 and ML-DSA-65');
  });

  // Node has native ML-DSA. Refusing its key import is what a browser without it does.
  describe.each([
    ['native', false],
    ['the JavaScript chunk', true],
  ])('ML-DSA through %s', (_, refuse) => {
    const loaded = vi.fn();
    beforeEach(() => {
      loaded.mockReset();
      vi.resetModules();
      vi.doMock('../src/settings/ml-dsa', async (original) => {
        loaded();
        return original();
      });
      if (!refuse) return;
      const native = crypto.subtle.importKey.bind(crypto.subtle) as (
        ...args: unknown[]
      ) => Promise<CryptoKey>;
      vi.spyOn(crypto.subtle, 'importKey').mockImplementation((async (...args: unknown[]) => {
        if (args[2] === 'ML-DSA-65') throw new DOMException('', 'NotSupportedError');
        return native(...args);
      }) as never);
    });
    afterEach(() => void vi.doUnmock('../src/settings/ml-dsa'));

    it('accepts a good file and rejects a changed or cut signature', async () => {
      const { verifySettings: verify } = await import('../src/settings/verify');
      const text = JSON.stringify(settings(1, { environment: 'prodüction' }));
      const good = await signSettings(text, current);
      const broken = (change: (sig: string) => string) => ({
        ...good,
        signatures: good.signatures.map((each) =>
          each.alg === 'ML-DSA-65' ? { ...each, sig: change(each.sig) } : each,
        ),
      });
      expect(await verify(good, publicKeys)).toEqual({ payload: text });
      for (const bad of [broken(flip), broken((sig) => sig.slice(0, 400))]) {
        expect(await verify(bad, publicKeys)).toEqual({ rejected: 'bad_signature' });
      }
      expect(loaded).toHaveBeenCalledTimes(refuse ? 1 : 0);
    });
  });

  it.each([null, 'text', {}, { payload: 'e30' }, { payload: 'e30', signatures: [null] }])(
    'rejects %j without throwing',
    async (file) => {
      expect(await verifySettings(file, publicKeys)).toEqual({ rejected: 'bad_shape' });
    },
  );
});

describe('a self-hosted file', () => {
  const settingsUrl = 'https://shop.example/agents.json';

  it('need not be signed', async () => {
    serve(settings(1, { site: 'anything' }));
    const it = client({ siteKey: undefined, publicKeys: undefined, settingsUrl });
    await it.refresh();
    expect(fetched.mock.calls[0]![0]).toBe(settingsUrl);
    expect(it.version).toBe(1);
  });

  it("must be signed once the site's keys are given", async () => {
    serve(settings(1));
    const it = client({ settingsUrl });
    await it.refresh();
    expect(it.onRejected.mock.calls).toEqual([['bad_shape']]);
    serve(await sign(settings(1)));
    await it.refresh();
    expect(it.version).toBe(1);
  });
});

describe('stopping journeys', () => {
  it('reads both flags', () => {
    const off = settings(1, { journeys: { 'get-quote': { enabled: false }, other: {} } });
    expect(isStopped(undefined, 'get-quote')).toBe(false);
    expect(isStopped(off, 'get-quote')).toBe(true);
    expect(isStopped(off, 'other')).toBe(false);
    expect(isStopped(off, 'constructor')).toBe(false);
    expect(isStopped(settings(1, { paused: true }), 'other')).toBe(true);
  });

  it.each<[string, Partial<Settings>]>([
    ['paused', { paused: true }],
    ['enabled', { journeys: { 'get-quote': { enabled: false } } }],
  ])('tells subscribers when %s arrives in the background', async (_, change) => {
    save(settings(1));
    serve(await sign(settings(2, change)));
    const report = vi.fn();
    const it = client({ report });
    const started = it.get();
    const stopped: boolean[] = [];
    it.subscribe(() => {
      throw new Error('a broken subscriber');
    });
    it.subscribe(() => stopped.push(isStopped(it.get(), 'get-quote')));
    const unsubscribe = it.subscribe(() => stopped.push(false));
    unsubscribe();
    expect(isStopped(it.get(), 'get-quote')).toBe(false);
    await it.refresh();
    expect(stopped).toEqual([true]);
    expect(report).toHaveBeenCalledTimes(1);
    // A run that began earlier still holds the settings it began with.
    expect(started?.version).toBe(1);
  });
});
