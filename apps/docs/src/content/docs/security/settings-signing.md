---
title: Settings signing
draft: true
sidebar:
  order: 2
---

Your settings file changes what agents see on your site without a release. StepHook signs each
file, and the SDK applies it only if its signatures are valid. Someone who changes the file on its way
to the page, or on the server that hosts it, can't change what your journeys do.

## How a file is checked

- StepHook signs the exact bytes of the file twice: with ES256 (ECDSA on the P-256 curve with
  SHA-256) and with ML-DSA-65, a post-quantum algorithm.
- Every browser checks ES256. A browser that supports ML-DSA-65 checks that too, and then both must
  be valid.
- The public keys ship inside the SDK. There is no address to fetch keys from, so there is none to
  attack.
- The browser's own Web Crypto does the checks. The SDK ships no cryptography code of its own.
- The file names its site and environment, so a file signed for another site is rejected.
- Each version has a higher number than the last. The SDK rejects a file older than the one it has.

If a file fails any check, the page carries on with the last good settings saved in the browser, or
with the defaults in your code.

The saved copy keeps its signatures, and the SDK checks them again on every page. Until it has, the
saved copy can only stop journeys. A script that edits the copy can't change your tools' text, turn
off a confirmation or block a later file.

Web Crypto needs HTTPS, so on a page without it a signed file is never applied.

## Post-quantum ready

ES256 is secure against today's computers, but a large enough quantum computer could forge its
signatures. ML-DSA-65 is designed to resist one, so every file carries that signature as well.

**It protects only visitors whose browser can check it.** As of December 2026, Chrome and Edge
can, and Firefox and Safari can't. For those visitors, ES256 is the only check. We don't send them a
JavaScript version of ML-DSA-65 instead.

The rest needs nothing from you:

- When a browser adds ML-DSA-65, the SDK you already have starts to require it there.
- Once all the browsers we support have it, an SDK release will require both signatures everywhere.
- Each signature names its algorithm, and the SDK ignores one it has no key for. We can add another
  algorithm to files later without breaking your site.

## Host the file yourself

A file you host is plain JSON by default, and your own server is what protects it. The copy saved in
the browser isn't checked either. To have the SDK check both, sign the file with your own keys and
give the SDK the public ones.
