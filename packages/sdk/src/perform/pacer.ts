import type { RunSnapshot, RunView } from '../engine';
import type { PerformContext } from '../seams';

/** Milliseconds between looks at the page. */
const POLL = 50;

export class Cancelled extends Error {}

/** Follows a journey's run during one call, and waits for the run or for the page. */
export class Pacer {
  /** The journey's latest run, ended or not. */
  run: RunView | undefined;
  /** Goes up each time the run enters a state, or another run starts. */
  moves = 0;
  #wake = () => {};
  #stops: (() => void)[] = [];

  constructor(
    context: PerformContext,
    readonly signal: AbortSignal,
  ) {
    const moved = () => {
      this.moves++;
      this.#wake();
    };
    const follow = () => {
      const run = context.run();
      if (run === this.run) return;
      this.run = run;
      if (run) this.#stops.push(run.subscribe(moved));
      moved();
    };
    const abort = () => this.#wake();
    signal.addEventListener('abort', abort);
    this.#stops.push(context.subscribe(follow), () => signal.removeEventListener('abort', abort));
    follow();
  }

  stop() {
    for (const stop of this.#stops) stop();
  }

  /** The run in progress. One that ended is history: the next action starts another. */
  active(): RunSnapshot | undefined {
    const snapshot = this.run?.snapshot();
    return snapshot?.status === 'active' ? snapshot : undefined;
  }

  /**
   * Waits until the run has moved past `from`, or `ready` is true. `false` when neither came within
   * `ms`. Throws `Cancelled` once the call is cancelled.
   */
  async until(ms: number, from = this.moves, ready = () => false): Promise<boolean> {
    const end = Date.now() + ms;
    for (;;) {
      if (this.signal.aborted) throw new Cancelled();
      if (this.moves !== from || ready()) return true;
      const left = end - Date.now();
      if (left <= 0) return false;
      await new Promise<void>((resolve) => {
        const timer = setTimeout(resolve, Math.min(left, POLL));
        this.#wake = () => {
          clearTimeout(timer);
          resolve();
        };
      });
    }
  }
}
