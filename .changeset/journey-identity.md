---
'@stephook/protocol': minor
---

A journey's `id` is its stable key, its `title` is free text for people, and a new optional
`toolName` is the name agents call its tool by. Without one, the tool is named from the id
(`get-quote` becomes `get_quote`) and `validateJourney` says so in its new `warnings`.

`isJourneyId`, `toolId`, `defaultToolName` and `toolNameOf` work with these names, and
`JourneyEventIdentity` types the fields that tie an event to a journey, version, run and step.
