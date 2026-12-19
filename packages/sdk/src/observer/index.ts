/**
 * The observer: it watches the page, turns what happens on marked elements into step events, and
 * is the only one that moves a run. It is the same for a person, a browsing agent and an adapter. It
 * never writes to the page.
 */
import type { Observer } from '../seams';
import { observeJourney } from './journey';
import { createPage, type Page } from './page';

export function createObserver(): Observer {
  const attached = new Map<string, () => void>();
  let page: Page | undefined;
  return {
    attach(journey, context) {
      page ??= createPage();
      attached.get(journey.id)?.();
      attached.set(journey.id, observeJourney(journey, context, page));
    },
    detach(id) {
      attached.get(id)?.();
      attached.delete(id);
    },
  };
}
