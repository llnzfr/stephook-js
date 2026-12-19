---
title: Kill switches
description: How to stop one journey or all of them, and what happens when the bundle can't be fetched.
draft: true
sidebar:
  order: 5
---

## Ways to stop

Your site bundle can stop a journey in three ways:

- **Switch one journey off.** Its settings say `enabled: false`.
- **Kill one journey.** Its id is listed in `killed.journeys`.
- **Kill every journey on the site.** `killed.site` is `true`.

A stopped journey is not observed and is not offered to agents. A link to it fills nothing, and
code that performs it gets the error `turned_off`.

A stopped journey stays stopped until a later bundle turns it on again.

On the page itself, a journey whose markers are missing fails its step, and the SDK raises an event
for it.

## When the bundle can't be fetched or checked

The page carries on, and the safe side wins:

- **Can't fetch it** (offline, blocked, or too slow). The SDK keeps the last good bundle saved in
  the browser. With none saved, it runs no journey.
- **Fails a check** (wrong signature, wrong site, or an older release than the one in use). The SDK
  ignores it and keeps what it has. It raises a `settings_rejected` event with the reason.
- **Saved copy not yet checked.** Until the SDK has checked its signatures again, the saved copy can
  only stop journeys. It can't bring one, turn one on or change text.

See [Bundle signing](/security/settings-signing/) for how a bundle is checked.
