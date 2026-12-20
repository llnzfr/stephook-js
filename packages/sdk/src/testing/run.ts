import type { Page } from '@playwright/test';
import { stepId, walkSteps, type JourneyData, type RunGoal } from '@stephook/protocol';
import type { PerformError, PerformResult, PerformStatus } from '../perform/result';
import { journeysFrom, type JourneysSource } from './journeys';
import { listen, type HeardEvent, type PageState } from './page';

/** Inside the page, where Playwright runs the functions below, nothing outside them exists. */
type Held = { __stephookTest: PageState };

export interface RunOptions {
  /**
   * What to do at each `confirm`, with the site's own control: press it (`accept`, the default) or
   * say no (`decline`). The helper only presses what a person could press.
   */
  confirm?: 'accept' | 'decline';
  /**
   * The journeys, so the helper knows which step is a `confirm`. Not needed for a journey with no
   * confirmation, or when the journey itself is passed in place of its id.
   */
  journeys?: JourneysSource;
  /** Milliseconds for the whole run. Defaults to 30 000. */
  timeout?: number;
}

/** What went wrong with the element a step looked for. */
export interface MarkerFault {
  /** The `data-stephook-key` the step looks for. */
  key: string;
  value?: string;
  problem?: 'missing' | 'wrong_kind' | 'repeated';
  /** What was there instead. */
  found?: string;
}

/** How a run went. Pass it to `expectJourney`. */
export interface JourneyRun {
  /** The journey's id. */
  journey: string;
  /** How the run ended: a path, `rejected` (the site refused a value) or `not_run`. */
  path: PerformStatus;
  /** Whether the journey's goal was met. */
  goal?: RunGoal;
  /** The step the run ended at, when it did not complete. */
  stoppedAt?: string;
  /** What stopped it, with the step. */
  error?: PerformError;
  /** The marker involved, when a step could not use its element. */
  marker?: MarkerFault;
  /** The `read` values, by step id. */
  results?: Record<string, unknown>;
  /** The goal's `report` fields. */
  report?: Record<string, unknown>;
  /** What `perform` said to do next. */
  message?: string;
  /** Every SDK event the run produced, in order. */
  events: HeardEvent[];
}

const MISSING_SDK =
  'There is no `window.stephook` on the page. Load the script tag, or in a test build set ' +
  '`window.stephook = stephook` from @stephook/sdk/browser, and call `stephook.init`.';

/** Waits for the SDK to be on the page and listens to it. */
export async function attach(page: Page, timeout: number): Promise<void> {
  try {
    await page.waitForFunction(
      () =>
        typeof (window as unknown as { stephook?: { journey?: unknown } }).stephook?.journey ===
        'function',
      undefined,
      { timeout: Math.min(timeout, 10_000) },
    );
  } catch (error) {
    throw new Error(MISSING_SDK, { cause: error });
  }
  await page.evaluate(listen, []);
}

function stepsOf(data: JourneyData | undefined) {
  const confirms = new Set<string>();
  const steps = data ? [...walkSteps(data.steps)] : [];
  for (const step of steps) if (step.confirm !== undefined) confirms.add(stepId(step));
  return { confirms, first: steps[0] && stepId(steps[0]), steps };
}

const attr = (key: string, value?: string) =>
  `[data-stephook-key="${key}"]${value === undefined ? '' : `[data-stephook-value="${value}"]`}`;

/** Presses the site's own control for a confirmation, or throws what the page lacks. */
async function answer(page: Page, data: JourneyData, id: string, how: 'accept' | 'decline') {
  const step = [...walkSteps(data.steps)].find((each) => stepId(each) === id)!;
  const locator = step.confirm!;
  const key = typeof locator === 'string' ? locator : locator.key;
  const value = typeof locator === 'string' ? undefined : locator.value;
  const own = page.locator(attr(key, value)).first();
  if (!(await own.isVisible())) return false;
  const verdict = page.locator(
    `${attr(key, value)} ${attr(`${key}-${how === 'accept' ? 'approve' : 'decline'}`)}`,
  );
  if ((await verdict.count()) > 0) {
    await verdict.first().click();
  } else if (how === 'accept') {
    await own.click();
  } else if (await own.evaluate((element) => element instanceof HTMLDialogElement)) {
    await page.keyboard.press('Escape');
  } else {
    throw new Error(
      `Journey "${data.id}" cannot be declined at "${id}": the page has no element with data-stephook-key="${key}-decline" inside the confirmation, and it is not a <dialog>.`,
    );
  }
  return true;
}

/**
 * Performs a journey on the page as a test, by its id, and says how it went.
 *
 * It calls `perform` on the `test` channel, so the run is recorded as a test's. At each `confirm`
 * it presses the site's own control, the way a person would, or declines. It does nothing else to
 * the page. The journey must be registered on the page already.
 */
export async function runJourney(
  page: Page,
  journey: string | JourneyData,
  args: Record<string, unknown> = {},
  options: RunOptions = {},
): Promise<JourneyRun> {
  const { confirm = 'accept', timeout = 30_000 } = options;
  const id = typeof journey === 'string' ? journey : journey.id;
  const data =
    typeof journey === 'object'
      ? journey
      : options.journeys && journeysFrom(options.journeys).find((each) => each.id === id);
  const { confirms, first } = stepsOf(data || undefined);

  await attach(page, timeout);
  const from = await page.evaluate(() => (window as unknown as Held).__stephookTest.events.length);
  await page.evaluate(
    ([name, given]) => {
      const sdk = (
        window as unknown as {
          stephook: { journey(id: string): { perform(a: unknown, o: unknown): Promise<unknown> } };
        }
      ).stephook;
      const store = (window as unknown as Held).__stephookTest;
      delete store.result;
      void sdk
        .journey(name as string)
        .perform(given, { channel: 'test' })
        .then((result) => {
          store.result = result;
        });
    },
    [id, args] as const,
  );

  const deadline = Date.now() + timeout;
  let pressed = -1;
  let seen: { result: PerformResult | undefined; events: HeardEvent[] };
  for (;;) {
    seen = (await page.evaluate((start) => {
      const store = (window as unknown as Held).__stephookTest;
      return { result: store.result, events: store.events.slice(start) };
    }, from)) as typeof seen;
    if (seen.result) break;
    const moves = seen.events.filter((event) => event.type === 'transition' && !event.offPath);
    const current = (moves.at(-1)?.to as string | undefined) ?? first;
    if (data && current !== undefined && confirms.has(current) && pressed < moves.length) {
      if (await answer(page, data, current, confirm)) pressed = moves.length;
    }
    if (Date.now() > deadline) {
      const hint =
        data === undefined
          ? ' If it is waiting at a confirmation, give the helper the journeys (option `journeys`) so that it can answer.'
          : '';
      throw new Error(
        `Journey "${id}" had not finished after ${timeout} ms${current ? `; it was at step "${current}"` : ''}.${hint}`,
      );
    }
    await page.waitForTimeout(50);
  }
  const result = seen.result;
  // The call can answer a moment before the event that says why is heard.
  for (let waited = 0; result.status === 'failed' && waited < 1000; waited += 50) {
    if (seen.events.some((event) => event.type === 'step_error')) break;
    await page.waitForTimeout(50);
    seen = (await page.evaluate((start) => {
      const store = (window as unknown as Held).__stephookTest;
      return { result: store.result, events: store.events.slice(start) };
    }, from)) as typeof seen;
  }
  const { events } = seen;

  const fault = events.findLast((event) => event.type === 'step_error');
  const declined = events.findLast(
    (event) => event.type === 'transition' && event.cause === 'declined',
  );
  const moves = events.filter((event) => event.type === 'transition' && !event.offPath);
  const stopped =
    result.status === 'completed'
      ? undefined
      : (result.error?.step ??
        (fault?.stepId as string | undefined) ??
        (declined?.stepId as string | undefined) ??
        (moves.at(-1)?.to as string | undefined) ??
        first);
  const { status, goal, error, results, report, message } = result;
  return {
    journey: id,
    path: status,
    ...(goal !== undefined && { goal }),
    ...(stopped !== undefined && { stoppedAt: stopped }),
    ...(error !== undefined && { error }),
    ...(fault?.marker !== undefined && {
      marker: {
        key: fault.marker,
        ...(fault.value !== undefined && { value: fault.value }),
        ...(fault.problem !== undefined && {
          problem: fault.problem as NonNullable<MarkerFault['problem']>,
        }),
        ...(fault.found !== undefined && { found: fault.found }),
      },
    }),
    ...(results !== undefined && { results }),
    ...(report !== undefined && { report }),
    ...(message !== undefined && { message }),
    events,
  };
}
