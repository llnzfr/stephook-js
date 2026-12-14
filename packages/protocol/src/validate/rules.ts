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
  /** A `run` step written with a function, whose handler name comes from its id. */
  inline?: boolean;
}

const AGENT_STEPS = ['fill', 'choose', 'click', 'waitFor', 'run'] as const;

export function checkRules(steps: LocatedStep[]): ValidationError[] {
  const errors: ValidationError[] = [];
  const seen = new Map<string, string>();
  // Steps may share a handler the app registers, but a function owns its name.
  const handlers = new Map<string, { path: string; inline: boolean }>();
  for (const { step, path, isLast, inline = false } of steps) {
    if (step.run !== undefined) {
      const earlier = handlers.get(step.run);
      if (earlier === undefined) handlers.set(step.run, { path, inline });
      else if (inline || earlier.inline) {
        errors.push({
          path,
          message: `Two \`run\` steps use the handler "${step.run}" (the first is at ${earlier.path}), and one is a function. Give the function's step another \`id\`.`,
        });
      }
    }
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
