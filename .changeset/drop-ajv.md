---
'@stephook/protocol': minor
---

`@stephook/protocol/validate` no longer depends on Ajv, which brought four more packages to every
site. It also works on a page whose Content Security Policy blocks `eval`, so `debug` does too.
