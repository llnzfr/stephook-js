import { stephook } from '@stephook/sdk/browser';

// Hear when a step could not use the element it names: the key is missing, the element is of the
// wrong kind, or several elements a person can see have the key.
stephook.on('marker_error', ({ journeyId, step, key, value, problem, found }) => {
  console.warn(`StepHook: ${journeyId}, step ${step}: ${problem}`, { key, value, found });
});
