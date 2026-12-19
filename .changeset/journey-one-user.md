---
'@stephook/protocol': minor
---

A journey has one user, and the format no longer says whether that is a person or an agent.

- The `takeOver` step is gone. A step only the account holder can pass is a `confirm` on the site's
  own control, with a `level`. A `confirm` has no `text`.
- `tool: { name, description }` replaces the journey's `description` and `toolName`. There is no
  name made from the id. `title` stays, as plain text for people.
- `expose` defaults to nothing. A journey that lists a driver in `expose` needs a `tool`.
- Settings change only `tool.name` and `tool.description` as text, and can now set `expose`.
  `listKeys`, keyed text and the machine states' `keys` are gone.

Each removed field fails validation with a message that says what to use instead.
