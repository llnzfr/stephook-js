---
'stephook': patch
---

`stephook.config.ts` loads in a package whose `package.json` says `"type": "commonjs"`. Node read
the config as CommonJS there, so its `export default` failed. `stephook dev` also sends an `ETag`
with each brief and answers `304` to a matching `If-None-Match`.
