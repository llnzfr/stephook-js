import { stephook } from '@stephook/sdk/browser';

// Every run ends with two facts: how the journey went, and whether its goal was met.
stephook.on('run_ended', ({ journeyId, path, goal }) => {
  const worked = goal === 'met';
  const asDesigned = path === 'completed' && goal === 'met';
  console.info(`StepHook: ${journeyId} ended ${path}, goal ${goal}`, { worked, asDesigned });
});
