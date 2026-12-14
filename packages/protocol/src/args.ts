import { toJourneyData } from './data';
import type { BranchStep, Journey, JsonSchema, StepData } from './journey';
import { stepId } from './walk';

export interface ArgsSchema {
  type: 'object';
  properties: Record<string, JsonSchema>;
  required: string[];
  additionalProperties: false;
}

/** Every step in document order, and whether it sits inside a branch that may not run. */
function* argSteps(
  steps: readonly StepData[],
  inBranch = false,
): Generator<[step: StepData, inBranch: boolean]> {
  for (const step of steps) {
    yield [step, inBranch];
    if (step.branch !== undefined) {
      for (const each of (step as BranchStep<JsonSchema, string>).branch) {
        yield* argSteps(each.steps, true);
      }
    }
  }
}

/**
 * The journey's arguments: one property per `fill` and `choose` step, named by step id.
 * A step outside any branch is required unless it is `optional`. A step inside a branch is never
 * required, because the run may take another case: the agent cannot know in advance which one.
 */
export function collectArgs(journey: Journey): ArgsSchema {
  const properties: Record<string, JsonSchema> = {};
  const required: string[] = [];
  for (const [step, inBranch] of argSteps(toJourneyData(journey).steps)) {
    if (step.fill === undefined && step.choose === undefined) continue;
    const id = stepId(step);
    properties[id] = step.schema;
    if (!step.optional && !inBranch) required.push(id);
  }
  return { type: 'object', properties, required, additionalProperties: false };
}
