---
'@stephook/sdk': minor
---

The settings saved in the browser are checked like a fetched file: they keep their signatures, and
until those are verified they can only stop journeys. A saved copy that a script on the page changed
is ignored, and can't block a later file.
