---
'@stephook/sdk': patch
---

`openJourneyLink` in `@stephook/sdk/testing` now looks only at the linked journey's events. A run of another journey that ends while the link opens, such as one the person finished just before, no longer fails the check.
