import { toJourneyData } from './data';
import type { Journey, StepData } from './journey';
import type { KeyedText } from './keyed-text';
import { stepId, walkSteps } from './walk';

export interface TextKey {
  key: string;
  /** The text in code, or `undefined` when the journey doesn't set one. */
  default: KeyedText | undefined;
}

/** Every text that settings and experiments can change, with its default, in journey order. */
export function listKeys(journey: Journey): TextKey[] {
  const data = toJourneyData(journey);
  const keys: TextKey[] = [
    { key: `${data.id}.description`, default: data.description },
    { key: `${data.id}.title`, default: data.title },
  ];
  for (const step of walkSteps(data.steps)) keys.push(...stepKeys(data.id, step));
  return keys;
}

/** The texts of one step that settings and experiments can change. */
export function stepKeys(journey: string, step: StepData): TextKey[] {
  const prefix = `${journey}.${stepId(step)}`;
  if (step.confirm !== undefined || step.takeOver !== undefined) {
    return [{ key: `${prefix}.text`, default: step.text }];
  }
  if (step.fill !== undefined || step.choose !== undefined) {
    return [
      { key: `${prefix}.title`, default: step.schema.title },
      { key: `${prefix}.description`, default: step.schema.description },
    ];
  }
  if (step.read !== undefined) {
    return [{ key: `${prefix}.description`, default: step.schema?.description }];
  }
  return [];
}
