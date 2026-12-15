---
'@stephook/protocol': minor
---

`compileJourney(journey)` compiles a journey to a statechart in StepHook's own machine format,
`stephook.machine/v0`, published as `machine.v0.json`. Each step is a state with the same closed
set of error exits (`stepErrorKinds`): `rejected` returns to the step, the others end the run as
`failed`. A `takeOver` no longer ends the run, which then waits for the goal. Also `coerceRead`,
`hashJourney`, `outcomes` and `defaultTimeouts`. A step id can no longer be `goal` or an outcome's
name, and a `read` schema's type must be one a page's text can become.
