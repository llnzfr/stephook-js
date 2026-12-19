---
'@stephook/sdk': minor
---

A journey is offered to agents only when its `expose`, or settings, list a driver. Its tool's name
and description come from settings, then from the journey's `tool`. An exposed journey with neither
is observed but not offered, and the SDK reports an `sdk_error`.
