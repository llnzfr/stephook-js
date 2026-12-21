import { stephook } from '@stephook/sdk/browser';

// Each step done moves the run on. A handler only listens: what it returns is ignored, and an
// error it throws is reported as an `sdk_error` event instead of breaking the page.
const stop = stephook.on('transition', ({ journeyId, runId, stepId, cause, channel }) => {
  console.debug(`StepHook: ${journeyId} run ${runId}: ${stepId} ${cause} (${channel})`);
});

// Unsubscribe when the part of your app that listens goes away.
window.addEventListener('pagehide', stop, { once: true });
