---
title: Kill switches
description: How to stop one journey or all of them, and what happens when settings can't be fetched.
draft: true
sidebar:
  order: 5
---

## Three ways to stop

The settings file has three levels:

- **One journey.** Set `enabled` to `false` on it.
- **All journeys on a site.** Set `paused` to `true`.
- **On the page.** A journey whose markers are missing from the page fails its step, and the SDK
  raises an event for it.

A stopped journey stays stopped until a later settings file turns it on again.

## When the settings can't be fetched or checked

The page carries on, and the safe side wins:

- **Can't fetch it** (offline, blocked, or too slow). The SDK keeps the last good settings saved in
  the browser, or its built-in defaults.
- **Fails a check** (wrong signature, wrong site, or an older version than the one in use). The SDK
  ignores it and keeps what it has. It raises a `settings_rejected` event with the reason.
- **Saved copy not yet checked.** Until the SDK has checked its signatures again, the saved copy can
  only stop journeys. It can't turn one on or change text.

See [Settings signing](/security/settings-signing/) for how a file is checked.
