---
title: Security
description: What StepHook can and cannot do on your site.
sidebar:
  label: Overview
  order: 0
---

This section is being written. It starts with what StepHook promises about your visitors' data.

## No network request without a site key

Without a site key, the SDK makes no network request: not to StepHook, and not to anyone else.
Every event goes only to the handlers you add with `stephook.on`, on the page.

- **In production** you always have a site key. The SDK then fetches your site's settings from
  StepHook. That request is data only: StepHook never sends code to your page.
- **In local development and tests** you can run with no site key, and nothing leaves the page.
- **The script tag** loads the SDK's own file from a public npm CDN, pinned to a version with an
  SRI hash. That file is the only code involved, and StepHook does not host it.

A test runs a journey from start to goal with no site key in Chromium, Firefox and WebKit, and
fails on any request the SDK makes.
