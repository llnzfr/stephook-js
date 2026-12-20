---
'@stephook/sdk': minor
'@stephook/protocol': minor
---

The runtime checks where it runs, and StepHook can stop every journey at once.

- With a site key, journeys run only on a host the signed bundle lists in `allowedHosts`. On any
  other host the SDK observes nothing, offers no tool, follows no link and sends no events, and says
  so once in the console. Your own machine (`localhost` and loopback addresses) is always allowed.
- The SDK reads StepHook's global flag, `flags.json` beside the bundle, with a one-second limit.
  When it says `killed`, no journey runs on the page. When it can't be read, the last answer this
  browser saw stands; with none, journeys run. The page never waits for it.
- `@stephook/protocol` exports the `Flags` type for that file.
