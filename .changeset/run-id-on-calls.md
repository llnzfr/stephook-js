---
'@stephook/protocol': minor
'@stephook/sdk': minor
---

The `partial_fill`, `link_performed` and `tool_call` events carry the optional `runId` of the run they were part of, so a link or a tool call can be joined to its run. The result of `perform` has the same `runId`. An agent is not sent it.
