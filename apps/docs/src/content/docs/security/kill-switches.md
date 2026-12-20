---
title: Kill switches
description: How to stop one journey or all of them, where journeys may run, and what happens when the bundle can't be fetched.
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

You can also take one way in away and keep the other: a journey's settings can set `expose` to only
`url` or only `webmcp`.

## Only on your own hosts

Your site bundle lists the hosts your site runs on (`allowedHosts`). On any other host, the SDK runs
no journey: it observes nothing, offers nothing to agents, follows no link and sends no events. A
site key copied onto someone else's site does nothing there. The browser console says once that the
host is not one of the site's allowed hosts.

The check is exact: `www.example.com` and `example.com` are two hosts, and each must be listed. It
does not apply on your own machine (`localhost`, a name under `.localhost`, `127.0.0.1` or `::1`),
nor to a local bundle from `stephook dev`.

## StepHook's own switch

StepHook can stop every journey on every site at once. The SDK reads a small file for this,
`https://cdn.stephook.com/v1/flags.json`, at the same time as your bundle, and waits for it at most
one second. Your page never waits for it: journeys start as usual and stop if the answer says so.

If the file can't be read (slow, blocked or not valid), the SDK uses the last answer this browser
saw. If it never saw one, journeys run.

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
