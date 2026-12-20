---
title: Serve journeys locally
description: Run your pulled journeys, or a draft, on your own machine before anyone publishes them.
sidebar:
  order: 4
---

```sh
npx stephook dev
```

Serves the file that `stephook pull` wrote to pages on your own machine, at
`http://localhost:4319/bundle.json`. Pull with `--drafts` first to try the draft your product team is
working on before it is published. To serve another file, pass `--file`; to use another port, pass
`--port`.

Point the SDK at it from a page on your machine, with `debug` on:
`stephook.init({ bundleUrl: 'http://localhost:4319/bundle.json', debug: true })`.

The SDK reads this file only with `debug` on and only on a page on your machine, such as
`localhost`. Anywhere else it ignores it and loads your site's signed bundle. Nobody signs a local
file, so nothing else may use it:

- The server answers on `127.0.0.1` only, so nothing on your network can reach it.
- It lets only pages on `localhost`, `*.localhost`, `127.0.0.1` and `[::1]` read the file.
- It reads the file again for each request, so pulling again updates your page on its next load.

It writes no file and makes no request to StepHook. Press Ctrl+C to stop it.
