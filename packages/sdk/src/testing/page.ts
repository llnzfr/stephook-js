/**
 * What runs inside the page. Every function here is serialised by Playwright and runs in the
 * browser, so none may use anything from outside itself.
 */

/** One event as the page heard it, without what cannot cross to the test (an error object). */
export interface HeardEvent {
  type: string;
  journeyId?: string;
  stepId?: string;
  stepKind?: string;
  from?: string;
  to?: string;
  cause?: string;
  offPath?: boolean;
  path?: string;
  goal?: string;
  status?: string;
  answer?: string;
  errorKind?: string;
  marker?: string;
  value?: string;
  problem?: string;
  found?: string;
  reason?: string;
  missing?: string[];
  invalid?: string[];
  ignored?: string[];
  unknown?: number;
  [field: string]: unknown;
}

/** What the test keeps on the page. */
export interface PageState {
  events: HeardEvent[];
  result?: unknown;
}

/**
 * Listens to the SDK on `window.stephook`, now or as soon as the page sets it, and keeps every
 * event. It is on before the page calls `init`, so nothing from the start of a page is missed.
 * Only listens: it never calls anything that acts on the page.
 */
export function listen(): void {
  const w = window as unknown as {
    __stephookTest?: PageState;
    stephook?: { on(type: 'event', handler: (event: Record<string, unknown>) => void): void };
  };
  const state = (w.__stephookTest ??= { events: [] });
  const heard = new WeakSet<object>();
  const attach = (sdk: unknown) => {
    const handle = sdk as NonNullable<typeof w.stephook> | undefined;
    if (!handle || typeof handle.on !== 'function' || heard.has(handle)) return;
    heard.add(handle);
    handle.on('event', ({ error: _error, ...event }) => {
      state.events.push(event as never);
    });
  };
  attach(w.stephook);
  const found = Object.getOwnPropertyDescriptor(w, 'stephook');
  // Already a plain value, or already watched: nothing more to wait for.
  if (found && !found.set && found.value !== undefined) return;
  if (found?.get && found.set) return;
  let value = w.stephook;
  Object.defineProperty(w, 'stephook', {
    configurable: true,
    enumerable: true,
    get: () => value,
    set: (next) => {
      value = next;
      attach(next);
    },
  });
}
