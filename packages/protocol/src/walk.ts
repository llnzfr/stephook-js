import {
  stepKinds,
  type BranchStep,
  type Locator,
  type MarkerRef,
  type StepKind,
  type StepOf,
} from './journey';

/** The kinds a value has. A valid step has exactly one. */
export function kindsOf(step: object): StepKind[] {
  return stepKinds.filter((kind) => (step as Record<string, unknown>)[kind] !== undefined);
}

/** The key and value a step names its element by. A `branch` has none. */
export function locatorOf<S>(step: StepOf<S>): MarkerRef | undefined {
  if (step.branch !== undefined) return undefined;
  const [kind] = kindsOf(step);
  const locator = (step as unknown as Record<string, Locator>)[kind as StepKind];
  return typeof locator === 'object' && locator !== null ? locator : { key: String(locator) };
}

/** A step's `id`, or else its key. */
export function stepId<S>(step: StepOf<S>): string {
  if (step.id !== undefined) return step.id;
  if (step.branch !== undefined) {
    // A branch has no marker of its own, so it is named after the first one it waits for.
    return `branch-${(step as BranchStep<S>).branch[0]?.when.marker}`;
  }
  return String(locatorOf(step)?.key);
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
