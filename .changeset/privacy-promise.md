---
'@stephook/sdk': patch
---

Without a site key or a settings URL, the SDK makes no network request, to StepHook or anyone else,
and events go only to `stephook.on` handlers. A test now checks this in Chromium, Firefox and
WebKit.
