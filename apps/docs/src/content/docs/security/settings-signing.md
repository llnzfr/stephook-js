---
title: Settings signing
draft: true
sidebar:
  order: 2
---

Your settings file changes what agents see on your site without a release. StepHook signs each
file, and the SDK applies it only if the signature is valid. Someone who changes the file on its way
to the page, or on the server that hosts it, can't change what your journeys do.

## How a file is checked

- StepHook signs the exact bytes of the file with ES256 (ECDSA on the P-256 curve with SHA-256).
- The public keys ship inside the SDK. There is no address to fetch keys from, so there is none to
  attack.
- The browser's own Web Crypto does the check. The SDK ships no cryptography code of its own.
- The file names its site and environment, so a file signed for another site is rejected.
- Each version has a higher number than the last. The SDK rejects a file older than the one it has.

If a file fails any check, the page carries on with the last good settings saved in the browser, or
with the defaults in your code.

Web Crypto needs HTTPS, so on a page without it a signed file is never applied.

## Post-quantum ready

ES256 is secure against today's computers, but a large enough quantum computer could forge its
signatures. Settings files do not have a post-quantum signature yet. The format is built so that we
can add one, such as ML-DSA, without breaking your site:

1. Each signature names its algorithm, and a file can carry more than one.
2. We first add the new signature beside ES256. The SDK version you have ignores it and keeps
   checking ES256.
3. A later SDK release then requires both signatures, so a forger would have to break both.

You move when you update the SDK. Files keep their ES256 signature for as long as SDK versions that
need it are in use.

We will add ML-DSA when the browsers your visitors use can check it themselves, or through a library
with an independent audit.

## Host the file yourself

A file you host is plain JSON by default, and your own server is what protects it. To have the SDK
check it, sign it with your own keys and give the SDK the public ones.
