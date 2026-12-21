---
'@stephook/sdk': minor
'stephook': minor
---

Test a draft locally and in CI with no change to your app.

- With a site key, the SDK on a page on your own machine first asks `http://127.0.0.1:4319/bundle.json`,
  where `stephook dev` serves the pulled file. If it answers, that bundle runs unsigned and StepHook
  is asked for nothing; if not, the site's signed bundle loads as usual. Other hosts never ask there.
- `serveLocalBundle(page)` in `@stephook/sdk/testing` serves the pulled file at that address in a
  Playwright test, so a CI run against the app on `localhost` runs drafts with no dev server.
- `stephook pull --drafts` writes the draft with every journey switched on.
