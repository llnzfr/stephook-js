---
'@stephook/protocol': minor
'@stephook/sdk': minor
---

The settings file, which changes what agents see without a release. `@stephook/protocol` has its
types, `settings.v0.json` and `validateSettings`. `@stephook/sdk/sign` has `createSettingsKeys` and
`signSettings`. Files are signed with ES256, and each signature names its algorithm, so another can
be added without breaking files or SDK versions already in use.
