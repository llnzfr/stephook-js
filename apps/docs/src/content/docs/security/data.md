---
title: Data collected
description: What a journey event holds, and what never leaves the page.
draft: true
sidebar:
  order: 4
---

## What the SDK sends today

Nothing leaves the page except one request for the settings file, and only when you give the SDK a
site key or a settings address. See [Content Security Policy](/security/csp/).

The SDK doesn't send events anywhere. A journey raises events on the page, and they go nowhere
unless your own code subscribes to them.

## What a journey event holds

An event describes where a journey is, not what the person typed.

- When it happened, and the journey it belongs to.
- A random id for the run, and a fingerprint of the journey's version.
- For a step: which step, its status, and for a failure only the kind of failure.
- For the end of a run: how the journey went, whether its goal was met, the step it ended on, and
  who acted (a person, or an agent).

## What the SDK keeps in the browser

So that a journey can cross page loads, the SDK keeps the state of a run in the tab's
`sessionStorage`: the step it is at, when something last happened, and the ids that name the run.
It holds no value a person typed on the page, it is never sent anywhere, and it is removed when the
run ends. See [Journeys across pages](/sdk/pages/).

A run that a [link](/sdk/links/) started also keeps the link's values that a later page still has
to fill, until the link is done. A value for a password, payment or one-time-code field is never
kept, and never filled.

## What never leaves the page

- **What a person types.** The SDK doesn't record it. A site's own error message can quote it, so
  an event carries the kind of error and never the message.
- **Response bodies.** A journey can name fields of a response to report. Only those fields are
  read, and nothing else.
- **A page's content,** other than what a `read` step returns to the agent that asked for it.

## Planned

When StepHook receives results, this page will say what is stored, for how long, and where. That
isn't built yet.
