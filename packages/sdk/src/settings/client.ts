import type { Settings, SignedSettings } from '@stephook/protocol';
import { isSettings } from './guard';
import type { SettingsPublicKey } from './keys';

/**
 * Where the settings in use came from: a file fetched on this page, the saved copy, or code. A
 * signed copy counts as `saved` once its signatures are checked.
 */
export type SettingsSource = 'stephook' | 'saved' | 'defaults';

/** Why a fetched file was not applied. */
export type RejectReason =
  | 'bad_shape'
  /** It lacks the signature of an algorithm that the keys require. */
  | 'missing_alg'
  | 'unknown_key'
  | 'bad_signature'
  /** The browser could not check the signatures, for example on a page without HTTPS. */
  | 'unverifiable'
  /** The file is for another site or environment. */
  | 'wrong_site'
  /** Its version is lower than one already applied. */
  | 'rollback';

export interface SettingsOptions {
  siteKey?: string | undefined;
  /** Defaults to `production`. */
  environment?: string | undefined;
  /** A file the site hosts itself, instead of StepHook's. */
  settingsUrl?: string | undefined;
  /** The keys that sign a self-hosted file. */
  publicKeys?: readonly SettingsPublicKey[] | undefined;
  /**
   * Whether the file must be signed. A self-hosted file need not be unless `publicKeys` is set.
   * StepHook's own is always checked, whatever this says.
   */
  verify?: boolean | undefined;
  /** Called once per reason. */
  onRejected?: ((reason: RejectReason) => void) | undefined;
  /** Called with an error that a callback threw. */
  report?: ((error: unknown) => void) | undefined;
}

export interface SettingsClient {
  /** The settings in use, or `undefined` for the defaults in code. A later file is a new object. */
  get(): Settings | undefined;
  readonly source: SettingsSource;
  readonly version: number | undefined;
  /** Called each time the settings in use change. Returns the function that stops it. */
  subscribe(listener: () => void): () => void;
  /** Checks the saved copy, then fetches the file and applies it if it passes too. Never rejects. */
  refresh(): Promise<void>;
}

const TIMEOUT = 3_000;

/** Whether the settings stop a journey: it then has no tool and is not observed. */
export function isStopped(settings: Settings | undefined, journeyId: string): boolean {
  if (!settings) return false;
  if (settings.paused) return true;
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

/** The payload of a signed file, before anyone has checked its signatures. */
function peek(text: string): unknown {
  try {
    const { payload } = parse(text) as SignedSettings;
    // Not `fromBase64Url`: sharing it with `verify` would put it in a chunk every page has to load.
    const binary = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    return parse(new TextDecoder().decode(Uint8Array.from(binary, (char) => char.charCodeAt(0))));
  } catch {
    return undefined;
  }
}

/** Only what stops journeys: all that a copy may do before its signatures are checked. */
const stopsOf = (settings: Settings): Settings => ({
  ...settings,
  journeys: Object.fromEntries(
    Object.entries(settings.journeys)
      .filter(([, { enabled }]) => enabled === false)
      .map(([id]) => [id, { enabled: false }]),
  ),
});

/**
 * Starts with the copy saved on an earlier page, or with nothing, so the page never waits. Any
 * script on the site can write to storage, so a signed file is saved with its signatures, and until
 * `refresh()` has checked them the copy can only stop journeys. `refresh()` also fetches the file.
 * Without a site key or a URL it does nothing: no request, no storage.
 */
export function createSettingsClient(options: SettingsOptions): SettingsClient {
  const { siteKey, environment = 'production', settingsUrl, publicKeys } = options;
  const url =
    settingsUrl ??
    (siteKey &&
      `https://cdn.stephook.com/settings/${encodeURIComponent(siteKey)}/${encodeURIComponent(environment)}.json`);
  const signed = settingsUrl === undefined || (options.verify ?? publicKeys !== undefined);
  const storageKey = `stephook:settings:${siteKey ?? settingsUrl}:${environment}`;

  const listeners = new Set<() => void>();
  const rejected = new Set<RejectReason>();

  const isOurs = (settings: Settings) =>
    settings.environment === environment && (siteKey === undefined || settings.site === siteKey);

  function readSaved(): string | undefined {
    try {
      return localStorage.getItem(storageKey) ?? undefined;
    } catch {
      return undefined; // Storage is blocked.
    }
  }

  const check = (settings: unknown): Settings | RejectReason => {
    if (!isSettings(settings)) return 'bad_shape';
    return isOurs(settings) ? settings : 'wrong_site';
  };

  /** The settings in a file, fetched or saved, or why they can't be used. */
  async function open(text: string): Promise<Settings | RejectReason> {
    if (!signed) return check(parse(text));
    try {
      const { verifySettings } = await import('./verify');
      const result = await verifySettings(parse(text), publicKeys);
      return 'rejected' in result ? result.rejected : check(parse(result.payload));
    } catch {
      return 'unverifiable';
    }
  }

  let current: Settings | undefined;
  let source: SettingsSource = 'defaults';
  /** What an unchecked saved copy stops. */
  let stops: Settings | undefined;
  let refreshing: Promise<void> | undefined;

  const saved = url ? readSaved() : undefined;
  if (saved !== undefined) {
    const settings = check(signed ? peek(saved) : parse(saved));
    if (typeof settings === 'string') {
      // Nothing to use.
    } else if (signed) stops = stopsOf(settings);
    else use(settings, 'saved');
  }

  function use(settings: Settings, from: SettingsSource): void {
    current = settings;
    source = from;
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
      const response = await fetch(from, {
        credentials: 'omit',
        signal: AbortSignal.timeout(TIMEOUT),
      });
      return response.ok ? await response.text() : undefined;
    } catch {
      return undefined; // Offline, blocked or too slow: not a bad file.
    }
  }

  async function checkSaved(text: string): Promise<void> {
    const settings = await open(text);
    // Still unknown whether it is genuine, so what it stops stays stopped.
    if (settings === 'unverifiable') return;
    if (typeof settings === 'string') stops = undefined;
    else use(settings, 'saved');
    tell();
  }

  /** The lowest version a fetched file may have. */
  async function lowest(): Promise<number> {
    // Without signatures a saved version proves nothing, and a false one would block every file.
    if (!signed) return source === 'stephook' ? current!.version : 0;
    // Another tab may have saved a later one since.
    const text = readSaved();
    const other = text === undefined ? undefined : await open(text);
    return Math.max(current?.version ?? 0, typeof other === 'object' ? other.version : 0);
  }

  async function load(from: string): Promise<void> {
    const downloading = download(from);
    if (stops && saved !== undefined) await checkSaved(saved);
    const text = await downloading;
    if (text === undefined) return;

    const settings = await open(text);
    if (typeof settings === 'string') return reject(settings);
    if (settings.version < (await lowest())) return reject('rollback');

    use(settings, 'stephook');
    try {
      localStorage.setItem(storageKey, text);
    } catch {
      // Storage is full or blocked: the next page starts on its defaults.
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
