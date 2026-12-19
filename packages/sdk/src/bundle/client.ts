import type { BundleSource, SignedBundle, SiteBundle } from '@stephook/protocol';
import { isBundle } from './guard';
import type { BundlePublicKey } from './keys';
import { isLoopback } from './loopback';

/**
 * Where the bundle in use came from: StepHook on this page, the copy saved on an earlier page, a
 * local file in development, or nowhere. A saved copy counts once its signatures are checked.
 */
export type { BundleSource };

/** Why a fetched bundle was not applied. */
export type RejectReason =
  | 'bad_shape'
  /** It lacks the signature of an algorithm that the keys require. */
  | 'missing_alg'
  | 'unknown_key'
  | 'bad_signature'
  /** The browser could not check the signatures, for example on a page without HTTPS. */
  | 'unverifiable'
  /** The bundle is for another site. */
  | 'wrong_site'
  /** Its version is lower than one already applied. */
  | 'rollback';

export interface BundleOptions {
  siteKey?: string | undefined;
  /**
   * A bundle on the developer's own machine, as `stephook dev` serves it. Nobody signed it, so it
   * is used only on a page that is itself on this machine.
   */
  localUrl?: string | undefined;
  /** The keys that sign the site's bundle, in place of StepHook's. For tests. */
  publicKeys?: readonly BundlePublicKey[] | undefined;
  /** Called once per reason. */
  onRejected?: ((reason: RejectReason) => void) | undefined;
  /** Called with an error that a callback threw. */
  report?: ((error: unknown) => void) | undefined;
}

export interface BundleClient {
  /**
   * The bundle in use, or `undefined` for none. A later bundle is a new object. Until a saved copy
   * is checked, this holds only what the copy stops: no journey and no setting.
   */
  get(): SiteBundle | undefined;
  readonly source: BundleSource;
  readonly version: number | undefined;
  /** The hash of the content of the bundle in use, once its signatures are checked. */
  readonly configHash: string | undefined;
  /** Where the bundle in use says events go. Only a signed bundle can say. */
  readonly ingest: string | undefined;
  /** Called each time the bundle in use changes. Returns the function that stops it. */
  subscribe(listener: () => void): () => void;
  /** Checks the saved copy, then fetches the bundle and applies it if it passes too. Never rejects. */
  refresh(): Promise<void>;
}

/** Where StepHook serves what it publishes. A released SDK asks here for good. */
export const CDN = 'https://cdn.stephook.com/v1';

const TIMEOUT = 3_000;

/** Whether the bundle stops a journey: it then has no tool and is not observed. */
export function isStopped(bundle: SiteBundle | undefined, journeyId: string): boolean {
  if (!bundle) return false;
  const { killed, settings } = bundle;
  if (killed.site || killed.journeys.includes(journeyId)) return true;
  // An id such as `constructor` must not find what every object has.
  return (
    Object.hasOwn(settings.journeys, journeyId) && settings.journeys[journeyId]?.enabled === false
  );
}

function parse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** The payload of a signed bundle, before anyone has checked its signatures. */
function peek(text: string): unknown {
  try {
    const { payload } = parse(text) as SignedBundle;
    // Not `fromBase64Url`: sharing it with `verify` would put it in a chunk every page has to load.
    const binary = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    return parse(new TextDecoder().decode(Uint8Array.from(binary, (char) => char.charCodeAt(0))));
  } catch {
    return undefined;
  }
}

/**
 * Only what stops journeys, or stops offering them: all that a copy may do before its signatures
 * are checked.
 */
const stopsOf = (bundle: SiteBundle): SiteBundle => ({
  site: bundle.site,
  environment: bundle.environment,
  version: bundle.version,
  configHash: bundle.configHash,
  publishedAt: bundle.publishedAt,
  journeys: [],
  catalogs: [],
  briefs: [],
  killed: bundle.killed,
  settings: {
    journeys: Object.fromEntries(
      Object.entries(bundle.settings.journeys).flatMap(([id, { enabled, expose }]) => {
        const off = enabled === false;
        const hidden = expose?.length === 0;
        return off || hidden
          ? [[id, { ...(off && { enabled: false }), ...(hidden && { expose: [] }) }]]
          : [];
      }),
    ),
  },
});

/**
 * Starts with nothing, so the page never waits. `refresh()` checks the copy saved on an earlier
 * page and fetches the site's bundle. Any script on the site can write to storage, so a bundle is
 * saved with its signatures, and until they are checked the copy can only stop journeys. Without a
 * site key or a local bundle it does nothing: no request, no storage.
 */
export function createBundleClient(options: BundleOptions): BundleClient {
  const { siteKey, publicKeys } = options;
  // Read once: a local bundle counts on this machine only, and a page does not move.
  const local =
    options.localUrl !== undefined && isLoopback(location.hostname) ? options.localUrl : undefined;
  if (options.localUrl !== undefined && local === undefined) {
    console.warn(
      `[stephook] The local bundle is ignored on ${location.hostname}: it is used only on localhost.`,
    );
  }
  const url = local ?? (siteKey && `${CDN}/${encodeURIComponent(siteKey)}/bundle.json`);
  const signed = local === undefined;
  const storageKey = `stephook:bundle:${siteKey}`;

  const listeners = new Set<() => void>();
  const rejected = new Set<RejectReason>();

  function readSaved(): string | undefined {
    try {
      return localStorage.getItem(storageKey) ?? undefined;
    } catch {
      return undefined; // Storage is blocked.
    }
  }

  const check = (bundle: unknown): SiteBundle | RejectReason => {
    if (!isBundle(bundle)) return 'bad_shape';
    return !signed || bundle.site === siteKey ? bundle : 'wrong_site';
  };

  /** The bundle in a file, fetched or saved, or why it can't be used. */
  async function open(text: string): Promise<SiteBundle | RejectReason> {
    if (!signed) return check(parse(text));
    try {
      const { verifyBundle } = await import('./verify');
      const result = await verifyBundle(parse(text), publicKeys);
      return 'rejected' in result ? result.rejected : check(parse(result.payload));
    } catch {
      return 'unverifiable';
    }
  }

  let current: SiteBundle | undefined;
  let source: BundleSource = 'defaults';
  /** What an unchecked saved copy stops. */
  let stops: SiteBundle | undefined;
  /** The text of the bundle in use, so the same one is not checked twice. */
  let applied: string | undefined;
  let refreshing: Promise<void> | undefined;

  const saved = signed && url ? readSaved() : undefined;
  if (saved !== undefined) {
    const bundle = check(peek(saved));
    if (typeof bundle !== 'string') stops = stopsOf(bundle);
  }

  function use(bundle: SiteBundle, from: BundleSource, text: string): void {
    current = bundle;
    source = from;
    applied = text;
    stops = undefined;
  }

  function guarded(run: () => void): void {
    try {
      run();
    } catch (error) {
      try {
        options.report?.(error);
      } catch {
        // Nowhere left to report it.
      }
    }
  }

  function reject(reason: RejectReason): void {
    if (rejected.has(reason)) return;
    rejected.add(reason);
    guarded(() => options.onRejected?.(reason));
  }

  const tell = () => {
    for (const listener of [...listeners]) guarded(listener);
  };

  async function download(from: string): Promise<string | undefined> {
    try {
      // The browser's own cache asks again with the ETag it kept, so an unchanged bundle costs one
      // short answer. Setting `If-None-Match` here would add a preflight request to every page.
      const response = await fetch(from, {
        credentials: 'omit',
        signal: AbortSignal.timeout(TIMEOUT),
      });
      return response.ok ? await response.text() : undefined;
    } catch {
      return undefined; // Offline, blocked or too slow: not a bad bundle.
    }
  }

  async function checkSaved(text: string): Promise<void> {
    const bundle = await open(text);
    // Still unknown whether it is genuine, so what it stops stays stopped.
    if (bundle === 'unverifiable') return;
    if (typeof bundle === 'string') stops = undefined;
    else use(bundle, 'saved', text);
    tell();
  }

  /** The lowest version a fetched bundle may have. */
  async function lowest(): Promise<number> {
    // Another tab may have saved a later one since.
    const text = readSaved();
    const other = text === undefined || text === applied ? undefined : await open(text);
    return Math.max(current?.version ?? 0, typeof other === 'object' ? other.version : 0);
  }

  async function load(from: string): Promise<void> {
    const downloading = download(from);
    if (stops && saved !== undefined) await checkSaved(saved);
    const text = await downloading;
    if (text === undefined) return;
    if (text === applied) {
      // The saved copy is the one StepHook serves now.
      source = signed ? 'stephook' : 'local';
      return;
    }

    const bundle = await open(text);
    if (typeof bundle === 'string') return reject(bundle);
    if (!signed) {
      use(bundle, 'local', text);
      return tell();
    }
    if (bundle.version < (await lowest())) return reject('rollback');

    use(bundle, 'stephook', text);
    try {
      localStorage.setItem(storageKey, text);
    } catch {
      // Storage is full or blocked: the next page starts with nothing.
    }
    tell();
  }

  return {
    get: () => current ?? stops,
    get source() {
      return source;
    },
    get version() {
      return current?.version;
    },
    get configHash() {
      return current?.configHash;
    },
    get ingest() {
      return signed ? current?.ingest : undefined;
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    refresh() {
      if (!url) return Promise.resolve();
      refreshing ??= load(url).finally(() => (refreshing = undefined));
      return refreshing;
    },
  };
}
