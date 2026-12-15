import type { Settings, SignedSettings } from '@stephook/protocol';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSettingsClient, isStopped, type SettingsOptions } from '../src/settings';
import type { SettingsPublicKey } from '../src/settings/keys';
import { createSettingsKeys, signSettings, type SettingsSigningKey } from '../src/settings/sign';
import { settingsVerifiers, verifySettings } from '../src/settings/verify';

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
  const changed = async (change: (sig: string) => string) => {
    const file = await sign(settings(9));
    const [signature] = file.signatures;
    return { ...file, signatures: [{ ...signature!, sig: change(signature!.sig) }] };
  };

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
      'with no signature',
      'missing_alg',
      async () => ({ ...(await sign(settings(9))), signatures: [] }),
    ],
    [
      'with only an algorithm it has no key for',
      'missing_alg',
      async () => {
        const file = await sign(settings(9));
        return { ...file, signatures: [{ ...file.signatures[0]!, alg: 'none' }] };
      },
    ],
    ['with a broken signature', 'bad_signature', () => changed(flip)],
    ['with a short signature', 'bad_signature', () => changed((sig) => sig.slice(0, 40))],
    ['with a signature that is not base64url', 'bad_shape', () => changed(() => '*')],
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

  it('accepts a file that the current and an unknown key both signed', async () => {
    const file = await sign(settings(1), [...stranger, ...current]);
    expect(await verifySettings(file, publicKeys)).toEqual({
      payload: JSON.stringify(settings(1)),
    });
  });

  it('will not sign with no key or an unknown algorithm', async () => {
    await expect(signSettings('{}', [])).rejects.toThrow('at least one key');
    await expect(signSettings('{}', [{ ...current[0]!, alg: 'none' }])).rejects.toThrow('ES256');
  });

  it.each([null, 'text', {}, { payload: 'e30' }, { payload: 'e30', signatures: [null] }])(
    'rejects %j without throwing',
    async (file) => {
      expect(await verifySettings(file, publicKeys)).toEqual({ rejected: 'bad_shape' });
    },
  );
});

/** Adding ML-DSA-65 later, with Node's own implementation standing in for the browser's. */
describe('a second algorithm, added later', () => {
  const ML_DSA = 'ML-DSA-65';
  const withMlDsa: typeof settingsVerifiers = {
    ...settingsVerifiers,
    [ML_DSA]: async (key, signature, message) => {
      const format = 'raw-public' as 'raw';
      const publicKey = await crypto.subtle.importKey(format, key, ML_DSA, false, ['verify']);
      return crypto.subtle.verify(ML_DSA, publicKey, signature, message);
    },
  };
  const text = JSON.stringify(settings(1));
  let es256Only: SignedSettings;
  let both: SignedSettings;
  let bothKeys: SettingsPublicKey[];

  beforeAll(async () => {
    const pair = (await crypto.subtle.generateKey(ML_DSA, true, [
      'sign',
      'verify',
    ])) as CryptoKeyPair;
    es256Only = await signSettings(text, current);
    const raw = await crypto.subtle.exportKey('raw-public' as 'raw', pair.publicKey);
    const sig = await crypto.subtle.sign(ML_DSA, pair.privateKey, new TextEncoder().encode(text));
    const base64url = (bytes: ArrayBuffer) => Buffer.from(bytes).toString('base64url');
    both = {
      ...es256Only,
      signatures: [{ alg: ML_DSA, kid: 'pq', sig: base64url(sig) }, ...es256Only.signatures],
    };
    bothKeys = [...publicKeys, { alg: ML_DSA, kid: 'pq', key: base64url(raw) }];
  });

  it("doesn't break today's SDK", async () => {
    expect(await verifySettings(both, publicKeys)).toEqual({ payload: text });
  });

  it('is required, with ES256, once the SDK has a key for it', async () => {
    expect(await verifySettings(both, bothKeys, withMlDsa)).toEqual({ payload: text });
    expect(await verifySettings(es256Only, bothKeys, withMlDsa)).toEqual({
      rejected: 'missing_alg',
    });
    for (const index of [0, 1]) {
      const signatures = both.signatures.map((each, i) =>
        i === index ? { ...each, sig: flip(each.sig) } : each,
      );
      expect(await verifySettings({ ...both, signatures }, bothKeys, withMlDsa)).toEqual({
        rejected: 'bad_signature',
      });
    }
  });

  it("doesn't break a site whose own keys are ES256 only", async () => {
    expect(await verifySettings(es256Only, publicKeys, withMlDsa)).toEqual({ payload: text });
  });

  it('is never skipped by an SDK that has the key but not the code', async () => {
    await expect(verifySettings(both, bothKeys)).rejects.toThrow(ML_DSA);
  });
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
