---
'@stephook/protocol': minor
'@stephook/sdk': minor
---

The settings file, which changes what agents see without a release. `@stephook/protocol` has its
types, `settings.v0.json` and `validateSettings`. `@stephook/sdk/sign` has `createSettingsKeys` and
`signSettings`: a file carries an ES256 and an ML-DSA-65 signature, and both must verify.
