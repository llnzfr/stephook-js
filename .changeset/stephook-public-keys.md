---
'@stephook/sdk': minor
---

The SDK now holds StepHook's own public keys, ES256 and ML-DSA-65: the keys that sign site bundles
today, the next ones, and the keys that sign the global flag. Until now both lists were empty, so
every bundle StepHook served was refused as `unknown_key` and every flag file was unreadable. A
browser that supports ML-DSA-65 checks the post-quantum signature as well as ES256, with no later
release needed. Pages that pass their own `publicKeys` are not affected.

An ML-DSA-65 key is 1,952 bytes that don't compress, so the script tag grows by about 7 kB and its
size limit moves from 25 kB to 33 kB. In the npm build the keys are in the part that loads when a
bundle arrives, so what every page with a journey loads is unchanged.
