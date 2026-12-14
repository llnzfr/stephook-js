/** What JSON Schema cannot say about a journey. */
import type { StepData } from '../journey';
import { stepId } from '../walk';

export interface ValidationError {
  /** For example `$.steps[3].branch[1].steps[0]`. */
  path: string;
  message: string;
}

export interface LocatedStep {
  step: StepData;
  path: string;
  isLast: boolean;
}

const AGENT_STEPS = ['fill', 'choose', 'click', 'waitFor', 'run'] as const;

export function checkRules(steps: LocatedStep[]): ValidationError[] {
  const errors: ValidationError[] = [];
  const seen = new Map<string, string>();
  for (const { step, path, isLast } of steps) {
    const id = stepId(step);
    const first = seen.get(id);
    if (first === undefined) seen.set(id, path);
    else {
      errors.push({
        path,
        message: `Two steps have the id "${id}" (the first is at ${first}). Give one its own \`id\`.`,
      });
    }
    if (step.takeOver !== undefined && !isLast) {
      errors.push({
        path,
        message: '`takeOver` ends the run, so it must be the last step of its list.',
      });
    }
  }
  if (!steps.some(({ step }) => AGENT_STEPS.some((kind) => step[kind] !== undefined))) {
    errors.push({
      path: '$.steps',
      message: `A journey needs at least one step an agent performs: ${AGENT_STEPS.join(', ')}.`,
    });
  }
  return errors;
}
