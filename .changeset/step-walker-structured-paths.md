---
'@stephook/protocol': minor
'@stephook/sdk': patch
'stephook': patch
---

A tool no longer has to take a problem's `path` apart. Every `ValidationError` also has `at`, the same place as a
list of keys, and a `code` that stays the same when its message is reworded (`validationCodes`). A `BriefError` has
`at` too. `locateSteps` gives every step with its place and whether it is inside a branch, and `pathText` writes a
place as text.

- `stepId`, `locatorOf` and `markersOf` read an unfinished draft without throwing.
- In the `path` of a journey's or an event's problem, a key that isn't a plain name is now quoted, as it already was
  in a bundle's: `$.steps[0].schema.properties["first name"]`.
- The MCP `save_draft` tool returns the `code` of each problem.
- The npm build of the SDK loads about 1 KB less on every page: the intent lists, which only the validator reads, are
  in a file of their own.
