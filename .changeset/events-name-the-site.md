---
'@stephook/sdk': patch
---

Results from Firefox and Safari are no longer lost on a page that hides its referrer, with the referrer policy
`no-referrer` or `same-origin`. Those browsers left the site's address out of the events they sent, so StepHook could
not tell which site they came from and dropped them. Events now also leave without cookies.
