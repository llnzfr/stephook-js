---
'@stephook/protocol': minor
'@stephook/sdk': minor
---

A run that nobody comes back to now ends by how long nothing has happened at its step.

- **`maxGap`** on any step, in milliseconds. Defaults by kind (`defaultMaxGaps`): 2 minutes for
  `fill`, `choose` and `click`, 5 for `confirm`, 10 for `waitFor`. A `read` and a `branch` have none:
  the gap of the step before carries on. There is no time limit for a whole journey.
- When the gap runs out the run ends `abandoned`, with `reason: 'stale'` and the step in
  `run_ended`. Its goal stays what it was. A stale run is not resumed.
- Any input on the page starts the gap again, on a marked element or not. The observer sends the
  run an `activity` event for it, a new kind of `StepEvent`.
- An event for a step the run is not at still moves nothing. It is now counted in the run's
  `context.offPath`, and counts as activity.
- A compiled step state has `maxGap`, and a run's snapshot has `activeAt` and `gap`.
- A `confirm` no longer fails with `timeout` after 5 minutes while its control is on the page. Its
  timeout counts only while the page isn't ready, as for the other steps.
- The SDK's fixed 5 minutes of idle time is gone.
