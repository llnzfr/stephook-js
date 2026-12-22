---
'@stephook/sdk': minor
---

The SDK now holds StepHook's own ES256 public keys: the key that signs site bundles today, the
next one, and the key that signs the global flag. Until now both lists were empty, so every bundle
StepHook served was refused as `unknown_key` and every flag file was unreadable. Pages that pass
their own `publicKeys` are not affected. The ML-DSA-65 keys are not in this release: a signature of
an algorithm the SDK holds no key for is ignored, so they can be added later without a change to
what is served. The script tag's size limit moves from 25 kB to 25.5 kB to hold the keys. The bundle signing page says what is checked today.
