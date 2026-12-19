---
'@stephook/sdk': minor
---

One package, separate entry points: `@stephook/sdk/browser` is the runtime, `@stephook/sdk/server`
holds server helpers and throws if loaded in a page, and the package root exports types only.
`dist/browser.global.js` is a self-contained script-tag build that reads its site key from
`data-site-key`, for sites without a build step. Import `stephook` from `@stephook/sdk/browser`,
and `defineJourney` from `@stephook/protocol`.
