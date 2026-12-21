---
'stephook': patch
---

`stephook.config.ts` loads with no Node warning in a project whose `package.json` has no
`"type"`. The CLI now tells Node the config is an ES module, so there is nothing to reparse.
