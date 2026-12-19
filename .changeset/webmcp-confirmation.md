---
'@stephook/protocol': minor
'@stephook/sdk': minor
---

The WebMCP tool and a run that waits at a confirmation.

- The call status `waiting_for_person` is now `waiting_for_confirmation`, in results and in the
  `tool_call` and `link_performed` events. A journey has one user, so the name no longer sets a
  person against an agent.
- A tool call that comes after the user confirmed, when the run has already ended, answers with how
  that run ended and the values it read. It no longer answers that the task has not started.
- The message at a confirmation tells the agent to tell the user and to call again with the same
  arguments.
