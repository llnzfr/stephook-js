---
'@stephook/protocol': minor
'@stephook/sdk': minor
---

One function now performs a journey for every way in, and every run records what drove it.

- **`stephook.journey(id).perform(args, options?)`** does a journey's steps on the real page. It
  checks `args` first and touches nothing when they are wrong, waits at a `confirm` for the user to
  answer on the site's own control, and resolves with the run's path as `status`, its `goal`, the
  `read` values, the goal's `report` and any error. It never rejects. `options.signal` stops the
  call and leaves the run. New types: `JourneyHandle`, `PerformOptions`, `PerformResult`,
  `PerformStatus`, `PerformError` and `PerformErrorKind`.
- The code that performs is a file of its own, loaded the first time a journey is performed. The
  WebMCP adapter calls it and no longer carries it.
- **Channel.** `run_started`, `step`, `run_ended` and `marker_error` carry `channel`: `page`,
  `webmcp`, `url`, `bot` or `test` (`runChannels`, `RunChannel`, `PerformChannel`). `perform` runs
  as `bot` unless `options.channel` is `test`.
- A `step` event's `actor` is now the channel that did the step, or `page` when it was done on the
  page itself. `run_ended` no longer has an `actor`.
- New error kinds for a call that did not run: `not_registered` and `turned_off`. A tool call cut
  short because its journey was turned off now answers `turned_off`, not `cancelled`.
