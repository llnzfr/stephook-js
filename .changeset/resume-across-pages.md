---
'@stephook/protocol': minor
'@stephook/sdk': minor
---

A journey now goes on across page loads, as one run.

- The SDK keeps a run's state in the tab's `sessionStorage` and picks it up on the next page: the
  same run id, channel and settings. It holds no value anyone typed, and it is removed when the run
  ends.
- Leaving a page no longer ends a run as `abandoned`. The page that loads next decides: past the
  step's `maxGap` the run ends `abandoned` with `reason: 'stale'`, once. A visitor may take a
  detour to another page and come back.
- A run kept by another version of the journey ends with `reason: 'journey_changed'`. A run
  finishes on the settings it started on.
- **`waitFor: { url }`** waits for a page by its path, with `*` for one segment (`PageRef`). The
  step needs an `id`. A compiled `waitFor` state then has `url` and no `marker`.
- A call that performed steps on one page is rejoined by a call with the same arguments on the
  next. The run's context lists the steps a call performed (`performed`).
- A saved run that can't be read is dropped, with no error on the page.
