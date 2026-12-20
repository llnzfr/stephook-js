---
'@stephook/protocol': minor
'@stephook/sdk': minor
'stephook': patch
---

Confirmation levels are checked, and an out-of-band confirm waits for its approval.

- A `confirm` with `level: 'out-of-band'` can name `approved`: the marker of the element the site
  shows once the user has approved elsewhere. The runtime approves the step when it appears;
  pressing the control only asks for approval. A step that never gets it ends `abandoned` (stale)
  after its `maxGap`. `approved` on any other level is an error, and an out-of-band confirm without
  one is a warning.
- `runJourney` in `@stephook/sdk/testing` checks each confirmation it answers and lists the results
  in `run.confirmations`: a `passkey` step must ask for a passkey with user verification (checked in
  Chromium with a virtual authenticator), and an `out-of-band` step needs its `approved` marker.
  `expectJourney(run).toGuardConfirmations()` fails on what it found.
- `stephook check` looks for the `approved` marker in the source like every other marker.
