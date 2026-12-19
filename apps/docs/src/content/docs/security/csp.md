---
title: Content Security Policy
description: The host to allow, and when the SDK makes no request at all.
draft: true
sidebar:
  order: 3
---

## No site key, no request

If you give the SDK neither a site key nor a settings address, it makes no network request. It runs
only the local test data you give it, and that is all.

## With a site key

With a site key, the SDK fetches your settings file from `cdn.stephook.com`. Allow that host in
`connect-src`:

```text
connect-src 'self' https://cdn.stephook.com
```

The request carries no cookies. It waits three seconds, and then the page carries on without it.

## If you host the settings yourself

Give the SDK a settings address on your own host. Then allow your host in `connect-src` instead, and
`cdn.stephook.com` isn't needed.

## Loading the runtime from a CDN

A site without a build can load the runtime with a script tag from a public npm CDN. Allow that CDN
in `script-src`, and add the Subresource Integrity hash for the version you pin.

## Planned

Sending results to StepHook, and fetching briefs and catalogs, aren't built yet. This page will list
any further hosts when they are.
