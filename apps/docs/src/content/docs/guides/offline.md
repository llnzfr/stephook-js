---
title: Work offline, and what production needs
description: What runs without an account in development and CI, and what production needs.
draft: true
sidebar:
  order: 6
---

import { Code } from '@astrojs/starlight/components';
import forwardEvents from '../../../samples/forward-events.ts?raw';

Everything works without an account in development and in CI. Production needs a site key from the
free developer tier.

## Without a key

With no site key, the SDK makes no network request. Journeys, catalogs and briefs come from local
test data, served by `stephook dev`. The SDK reads that local bundle only with `debug` on and only
on a page on your own machine, such as `localhost`. These all work:

- The observer, which follows a journey on the page whoever acts.
- `perform`, which runs a journey from code.
- The WebMCP adapter, which offers a journey to agents as a tool.
- Links that open your page with a journey filled in.
- The dev overlay.
- `stephook check`.
- Your tests, with the Playwright helper.

## Pulled files for tests and CI

`stephook pull` fetches the bundle you published, so a test or a CI job runs against what
production runs. Don't commit the pulled files. Pull them again for each run.

## In production

A site key tells the SDK where to fetch your site bundle: your journeys and their settings, signed
by StepHook. The SDK saves the last good one in the browser, so your journeys keep working when
StepHook can't be reached. StepHook is the only production source:
journeys come from StepHook, and `brief()` on your server serves your briefs from StepHook. There is
no production mode without an account. The developer tier is free.

## Send the events to your own analytics

Subscribe with `stephook.on`. The handler gets every event the SDK emits for a journey.

<Code code={forwardEvents} lang="ts" title="forward-events.ts" />

The events are the same ones StepHook receives, so your analytics and StepHook's results agree.
