import { stepKinds, type BranchStep, type StepKind, type StepOf } from './journey';

/** The kinds a value has. A valid step has exactly one. */
export function kindsOf(step: object): StepKind[] {
  return stepKinds.filter((kind) => (step as Record<string, unknown>)[kind] !== undefined);
}

/** A step's `id`, or else its marker or key. */
export function stepId<S>(step: StepOf<S>): string {
  if (step.id !== undefined) return step.id;
  if (step.branch !== undefined) {
    // A branch has no marker of its own, so it is named after the first one it waits for.
    return `branch-${(step as BranchStep<S>).branch[0]?.when.marker}`;
  }
  const [kind] = kindsOf(step);
  return String((step as unknown as Record<string, unknown>)[kind as StepKind]);
}

/** Every step in document order, the steps inside branches included. */
export function* walkSteps<S>(steps: readonly StepOf<S>[]): Generator<StepOf<S>> {
  for (const step of steps) {
    yield step;
    if (step.branch !== undefined) {
      for (const branch of (step as BranchStep<S>).branch) yield* walkSteps(branch.steps);
    }
  }
}
