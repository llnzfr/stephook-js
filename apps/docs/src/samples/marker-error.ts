import { stephook } from '@stephook/sdk/browser';

// Hear when a step could not use the element it names: the key is missing, the element is of the
// wrong kind, or several elements a person can see have the key.
stephook.on('step_error', ({ journeyId, stepId, marker, value, problem, found }) => {
  if (problem === undefined) return;
  console.warn(`StepHook: ${journeyId}, step ${stepId}: ${problem}`, { marker, value, found });
});
