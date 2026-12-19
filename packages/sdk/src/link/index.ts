/**
 * The link adapter: its own chunk, loaded only when a journey is offered by link. It performs the
 * journey with the link's values, as far as the first confirmation and never past it: the user
 * reviews the page and presses the site's own button.
 */
import { walkSteps, type JourneyData } from '@stephook/protocol';
import { isPath } from '../path';
import type { AgentDriver, DriverContext } from '../seams';

/** The intents that change nothing. A journey with one may run to its end from a link. */
export const READ_ONLY = /^(search|view|check)\./;

/** The longest name an agent can give itself in a link. */
const NAME_LENGTH = 64;

export function createLinkDriver(): AgentDriver {
  const attached = new Map<
    string,
    { journey: JourneyData; context: DriverContext; detached: AbortController }
  >();

  const driver: AgentDriver = {
    name: 'url',
    attach(journey, context) {
      driver.detach(journey.id);
      attached.set(journey.id, { journey, context, detached: new AbortController() });
    },
    detach(id) {
      attached.get(id)?.detached.abort();
      attached.delete(id);
    },
    open(id, { args, via, resumed }) {
      const entry = attached.get(id);
      if (entry === undefined) return;
      const { journey, context, detached } = entry;
      const ignore = (reason: string) => context.emit({ type: 'link_ignored', reason });
      if (!resumed) {
        const { start, intent, steps } = journey;
        // On a site that routes with `#`, the page is the route inside the hash.
        const route = location.hash.slice(1).split('?')[0]!;
        if (start === undefined || !(isPath(start, location.pathname) || isPath(start, route))) {
          return ignore('wrong_page');
        }
        // A link never submits. Validation says so first; this holds for a journey it never saw.
        const confirms = [...walkSteps(steps)].some((step) => step.confirm !== undefined);
        if (!confirms && !READ_ONLY.test(intent)) return ignore('no_confirm');
      }

      const from = Date.now();
      let isFirst = !resumed;
      void context
        .perform(args, detached.signal, {
          left(report) {
            if (isFirst) {
              context.emit({
                type: 'link_opened',
                ...report,
                ...(via !== undefined && { declaredAgent: via.slice(0, NAME_LENGTH) }),
              });
            } else {
              for (const argument of report.sensitive) {
                context.emit({ type: 'link_value_ignored', argument, reason: 'sensitive' });
              }
            }
            isFirst = false;
          },
        })
        .then((result) => {
          // Never the message: it can be the site's own, with what the user typed in it.
          const { kind, step } = result.error ?? {};
          context.emit({
            type: 'link_performed',
            status: result.status,
            ...(result.goal !== undefined && { goal: result.goal }),
            ms: Date.now() - from,
            ...(kind !== undefined && { errorKind: kind }),
            ...(step !== undefined && { step }),
          });
        });
    },
  };
  return driver;
}

export const driver = createLinkDriver();
