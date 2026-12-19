---
'@stephook/protocol': minor
'@stephook/sdk': minor
---

The browser runtime takes journeys with JSON Schema only. The Standard Schema converter is no
longer in the code a page loads.

- `stephook.register` and `init({ journeys })` take `JourneyData`: a schema from a library such as
  Zod must go through `toJourneyData` first, in a test, the CLI or a build step.
- `compileJourney`, `collectArgs` and `collectResults` take `JourneyData` and no longer convert.
- `defineJourney` still accepts a journey written with library schemas, and returns it as it is.
- A test fails the build if the converter reaches the code a page loads up front.
