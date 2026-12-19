---
title: Install
description: Add the StepHook SDK to a site, with npm or a script tag.
draft: true
sidebar:
  order: 2
---

StepHook is one package, `@stephook/sdk`. Install it from npm if your site has a build step. Use the
script tag if it doesn't.

## With npm

```sh
npm i @stephook/sdk
```

Import from the entry point for the place your code runs:

| Import                  | Use it in            | What it holds                                                           |
| ----------------------- | -------------------- | ----------------------------------------------------------------------- |
| `@stephook/sdk/browser` | Code for the page    | The runtime: it watches the page and runs journeys.                     |
| `@stephook/sdk/server`  | Code for your server | Server helpers. If a page loads it, it throws and names the import.     |
| `@stephook/sdk`         | Types only           | The shared types. It holds no code, so it can't load the wrong runtime. |

```ts
import { stephook } from '@stephook/sdk/browser';

stephook.init({ siteKey: 'sk_live_…' });
```

Your bundler keeps server code out of the page: the browser entry never imports the server one.

## With a script tag

Load the build from jsDelivr, which serves it from the npm package. Pin a version and add its SRI
hash, so the browser refuses any file that differs from the one you checked:

```html
<script
  src="https://cdn.jsdelivr.net/npm/@stephook/sdk@VERSION/dist/browser.global.js"
  integrity="sha384-HASH"
  crossorigin="anonymous"
  data-site-key="sk_live_…"
></script>
```

The script reads its site key from `data-site-key`, starts, and sets `window.stephook`. It is one
self-contained file, so the hash covers all the code it runs. StepHook's own servers send only data,
never code.

Two things are left out to keep it small:

- **WebMCP.** If a journey exposes WebMCP and the browser has no WebMCP yet, add the WebMCP polyfill
  tag before this one:
  `<script src="https://cdn.jsdelivr.net/npm/@w3c/webmcp-polyfill/dist/polyfill.js"></script>`.
- **Debug checks.** Checking journeys as you write them needs the npm package.
