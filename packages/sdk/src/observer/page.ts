/** One set of listeners for every journey on the page. They watch and never stop an event. */

const EVENTS = ['input', 'change', 'click', 'focusout', 'cancel'] as const;
/** At most one look at the page in this many ms, however much it changes. */
const THROTTLE = 25;

export interface Watcher {
  /** Something happened to an element. Called before the page's own handlers. */
  input(event: Event, target: Element): void;
  /** The visit is over. */
  leave(): void;
}

export interface Page {
  add(watcher: Watcher): () => void;
  /** Calls `look` soon after the page changes, until the returned function is called. */
  onChange(look: () => void): () => void;
}

export function createPage(): Page {
  const watchers = new Set<Watcher>();
  const looks = new Set<() => void>();
  let pending: ReturnType<typeof setTimeout> | undefined;

  const mutations = new MutationObserver(() => {
    pending ??= setTimeout(() => {
      pending = undefined;
      for (const look of [...looks]) look();
    }, THROTTLE);
  });

  const onEvent = (event: Event) => {
    // Inside an open shadow root the window only sees the host.
    const target = event.composedPath()[0] ?? event.target;
    if (target instanceof Element) for (const each of [...watchers]) each.input(event, target);
  };
  const onLeave = (event: PageTransitionEvent) => {
    // A page kept in the back-forward cache may come back, and its runs with it.
    if (!event.persisted) for (const each of [...watchers]) each.leave();
  };

  return {
    add(watcher) {
      if (watchers.size === 0) {
        for (const type of EVENTS)
          window.addEventListener(type, onEvent, { capture: true, passive: true });
        window.addEventListener('pagehide', onLeave);
      }
      watchers.add(watcher);
      return () => {
        if (!watchers.delete(watcher) || watchers.size > 0) return;
        for (const type of EVENTS) window.removeEventListener(type, onEvent, { capture: true });
        window.removeEventListener('pagehide', onLeave);
      };
    },
    onChange(look) {
      if (looks.size === 0) {
        mutations.observe(document, {
          subtree: true,
          childList: true,
          attributes: true,
          characterData: true,
        });
      }
      looks.add(look);
      return () => {
        looks.delete(look);
        if (looks.size === 0) mutations.disconnect();
      };
    },
  };
}
