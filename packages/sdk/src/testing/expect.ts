import type { JourneyRun } from './run';

const PROBLEMS: Record<string, string> = {
  missing: 'no element on the page has it',
  wrong_kind: 'the element that has it is not one this step can use',
  repeated: 'more than one element has it, and the step names no value to tell them apart',
};

/** Why the run stopped, in the words of whoever has to fix the page. */
function why(run: JourneyRun): string {
  const at = run.stoppedAt ? ` at step "${run.stoppedAt}"` : '';
  const { marker, error } = run;
  if (marker) {
    const key = `data-stephook-key="${marker.key}"${marker.value ? ` data-stephook-value="${marker.value}"` : ''}`;
    const problem = marker.problem ? `: ${PROBLEMS[marker.problem] ?? marker.problem}` : '';
    const found = marker.found ? ` (found: ${marker.found})` : '';
    return `${at}, which looks for ${key}${problem}${found}`;
  }
  if (error) return `${at}: ${error.message} [${error.kind}]`;
  return at;
}

const ended = (run: JourneyRun) =>
  `ended ${run.path}${run.path === 'completed' && run.goal ? `, goal ${run.goal}` : ''}`;

/** Thrown by a failed expectation. A test runner shows its message as it is. */
export class JourneyExpectationError extends Error {
  override name = 'JourneyExpectationError';
}

export interface JourneyExpectation {
  /** The run went to its end: the path is `completed`. */
  toComplete(): void;
  /** The run completed and the journey's goal was met. */
  toMeetGoal(): void;
  /** The run ended `declined`: the user said no at a confirmation. */
  toBeDeclined(): void;
}

/**
 * Expectations on a run, with failures that name the journey, the step and the `data-stephook-key`
 * that was missing or of the wrong kind.
 */
export function expectJourney(run: JourneyRun): JourneyExpectation {
  const fail = (wanted: string): never => {
    throw new JourneyExpectationError(
      `Journey "${run.journey}" was expected to ${wanted}, but ${ended(run)}${why(run)}.`,
    );
  };
  const complete = () => {
    if (run.path !== 'completed') fail('complete');
  };
  return {
    toComplete: complete,
    toMeetGoal() {
      complete();
      if (run.goal !== 'met') fail('meet its goal');
    },
    toBeDeclined() {
      if (run.path !== 'declined') fail('end declined');
    },
  };
}
