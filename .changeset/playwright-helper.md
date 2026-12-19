---
'@stephook/sdk': minor
---

New entry point `@stephook/sdk/testing`: Playwright helpers that test a journey in seconds, with no
model and no network call to StepHook.

- **`runJourney(page, id, args, { confirm, journeys })`** performs the journey on the `test`
  channel, presses the site's own control at each `confirm` (or declines), and resolves with the
  run's `path`, `goal`, the step it stopped at and, when a step could not use its element, the
  `data-stephook-key` and what was wrong with it.
- **`expectJourney(run)`** has `toComplete()`, `toMeetGoal()` and `toBeDeclined()`. A failure names
  the journey, the step and the key that was missing or of the wrong kind.
- **`openJourneyLink(page, url, { fields })`** opens a journey link and checks that the page was
  filled and that the run stopped at the first `confirm`, which it never presses.
- `journeys` can be an array, a site bundle, a signed bundle as the CLI pulls it, or the path of a
  file. Nothing is fetched, and no signature is checked.
- `@playwright/test` is an optional peer dependency. The entry point throws if a page loads it, and
  the browser entry holds none of its code. The helper needs `window.stephook` on the page, which
  the script tag sets.
