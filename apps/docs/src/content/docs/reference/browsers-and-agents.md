---
title: Browsers and agents
draft: true
sidebar:
  order: 6
---

This page is being written. The section below describes how the SDK tells agents from people.

## Telling agents from people

Every event says who the SDK takes the visitor to be, in its `agent` field. That is an estimate,
with one exception: a run that an agent drove through a journey's tool has the `channel`
`webmcp`, and that is exact.

| Class          | What it means                                                                                        |
| -------------- | ---------------------------------------------------------------------------------------------------- |
| `signed`       | The agent proved who it is with a signature. Only a server can check one, so the page never says it. |
| `declared`     | The agent says it is one: its user agent names it, or it called a journey's tool.                    |
| `likely_agent` | The browser says it is automated, or input arrived in two machine-like ways.                         |
| `human`        | None of those.                                                                                       |

When an agent names itself in its user agent, `agentName` holds that name. It is the agent's own
word, and nothing checks it.

### The signals

The SDK reads signals that the browser gives anyway. It never sets a trap, never blocks anyone and
never changes the page, and it keeps no value anyone typed: it only notes that a signal fired.

| Signal                | Fires when                                                    | Counts as                   |
| --------------------- | ------------------------------------------------------------- | --------------------------- |
| `webmcp_call`         | An agent called a journey's tool.                             | `declared`                  |
| `agent_user_agent`    | The user agent holds a token agents use to name themselves.   | `declared`                  |
| `webdriver`           | The browser says it is driven by automation.                  | `likely_agent`              |
| `automation_globals`  | The page has globals that automation drivers leave.           | `likely_agent`              |
| `headless_user_agent` | The user agent says the browser is headless.                  | `likely_agent`              |
| `untrusted_events`    | An event came from a script, not from the person's own input. | `likely_agent` with another |
| `no_pointer_movement` | A click landed somewhere with no pointer moved or pressed.    | `likely_agent` with another |
| `instant_fill`        | A text field changed with no key pressed and nothing pasted.  | `likely_agent` with another |
| `machine_typing`      | Keys came faster than people type.                            | `likely_agent` with another |

The last four count only in pairs. One alone is common in people's own sessions: a keyboard or
screen-reader user, the browser's autofill, dictation, or a script of the site's own each trips one
of them. A click from the keyboard or from assistive technology never counts as a click without a
pointer.

`run_ended` lists the signals that had fired in the visit by then, in `agentSignals`, so the
classes can be checked against real sessions.

### How far to trust it

Most browsing agents look like a person inside the page today, so many of them are counted as
`human`. Read every split by `agent` as an estimate, and treat `webmcp` runs as the only exact
count of agents.
