import { toJourneyData } from './data';
import type { Journey, JsonSchema } from './journey';
import { stepId, walkSteps } from './walk';

export interface ArgsSchema {
  type: 'object';
  properties: Record<string, JsonSchema>;
  required: string[];
  additionalProperties: false;
}

/** The journey's arguments: one property per `fill` and `choose` step, named by step id. */
export function collectArgs(journey: Journey): ArgsSchema {
  const properties: Record<string, JsonSchema> = {};
  const required: string[] = [];
  for (const step of walkSteps(toJourneyData(journey).steps)) {
    if (step.fill === undefined && step.choose === undefined) continue;
    const id = stepId(step);
    properties[id] = step.schema;
    if (!step.optional) required.push(id);
  }
  return { type: 'object', properties, required, additionalProperties: false };
}
