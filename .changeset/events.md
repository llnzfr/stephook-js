---
'@stephook/protocol': minor
'@stephook/sdk': minor
---

Events have a published format, and with a site key they are sent to StepHook.

- `@stephook/protocol` has the type of every event (`EventMap`, `AnyEvent`), and
  `@stephook/protocol/validate` has `validateEvent`, `validateEventBatch` and the schema.
  `event.v1.json` is its JSON Schema. Every event carries `schemaVersion`, a random `eventId`, the
  site key, the bundle in use, the SDK's version and how it was installed.
- Events are renamed to the names that are stored. `step` is now `transition`, with `stepId`,
  `from`, `to`, `cause` and `isTrusted`. `marker_error` and a refused input are `step_error`. A
  confirmation's answer is `confirm`. `link_opened` and `link_value_ignored` are `partial_fill`.
  `tool_registered` and `tool_unavailable` are `connection`. A link to a journey the site does not
  have is `unknown_journey`. `step` is `stepId` on every event.
- No event has `actor` any more. A run's `channel` says what drove it, and `isTrusted` whether a
  person's own input did a step.
- `run_ended` has `ms`, and `report` with the fields the journey's goal names.
- `stephook.on` is typed by the event's type. Augment `JourneySteps` to have `journeyId` and
  `stepId` as your own ids.
- `stephook.identify({ sessionId, personId })` adds your own analytics ids to every event.
- With a site key, events are sent in batches of at most 50 events and 32 KB with
  `navigator.sendBeacon`, to the address the site's checked bundle names, when a batch fills and
  when the page is left. Without a site key, nothing is sent. What a handler gets as `error` is
  never sent: only its name, as `thrown`.
