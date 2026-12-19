# Spike: recognising agents on the page

Question: when a run was not started through a StepHook driver, can the page tell whether an
agent or a person did it, well enough to label results? This spike records cooperative signals on
a test page and measures each one. It never traps, blocks or changes what a visitor sees. A run
that comes through the WebMCP driver needs none of this: it is tagged exactly.

Nothing here ships. If the signals hold up, the classification moves into `@stephook/sdk` with its
thresholds documented.

## Signals

| Signal                | Kind      | Fires when                                                           | Known false positives            |
| --------------------- | --------- | -------------------------------------------------------------------- | -------------------------------- |
| `webmcp_call`         | exact     | the page's WebMCP tool was called                                    | none                             |
| `signed_web_bot_auth` | declared  | the request carried `Signature-Input` and `Signature` (Web Bot Auth) | none                             |
| `agent_user_agent`    | declared  | the user agent holds a token in `agent-tokens.json`                  | a person spoofing it             |
| `webdriver`           | flag      | `navigator.webdriver` is true                                        | people using test tooling        |
| `automation_globals`  | flag      | the page has globals that automation drivers leave                   | none seen                        |
| `headless_user_agent` | flag      | the user agent says `Headless`                                       | none seen                        |
| `untrusted_events`    | behaviour | any event with `isTrusted: false`                                    | some site scripts and extensions |
| `no_pointer_movement` | behaviour | clicks happened with no pointer movement at all                      | keyboard and screen-reader users |
| `instant_fill`        | behaviour | a text field changed with no key pressed and nothing pasted          | browser autofill, dictation      |
| `machine_typing`      | behaviour | the median gap between keys is under 20 ms                           | password managers that type      |

Two combined rules are measured too: **any strong signal** (exact, declared or flag), and
**strong, or two behaviour signals**.

## Run it

```sh
node server.mjs          # serves http://localhost:4300 and appends each visit to sessions.jsonl
node analyze.mjs         # prints the table for sessions.jsonl, or for a file you name
```

Open `http://localhost:4300/?label=<label>`, fill in the form and submit. A label that starts with
`agent` or `automation` counts as an agent; any other counts as a person. Labels we use:

- People: `human-mouse`, `human-keyboard` (Tab and Enter only), `human-screen-reader`,
  `human-autofill` (let the browser fill the ZIP), `human-mobile`.
- Agents: `agent-<product>-<mode>`, one per browsing agent we can reach, asked in plain words to
  "get a car insurance quote for ZIP 94103 and a Ford". For an agent that can't reach
  `localhost`, expose the server through a tunnel.

Aim for at least five sessions per label. `run-automation.mjs` adds scripted baselines (it needs
`playwright` installed).

## First results (2026-12-19): automation baselines only

These come from `run-automation.mjs` in headless Chromium: Playwright's `fill`, key-by-key typing,
values set in script, and a WebMCP call through the official polyfill. They show that the recorder
and the analysis work. **They say nothing yet about real agents or about people.** Precision can't
be measured until human sessions exist. The data is in `results/2026-12-19-automation.jsonl`.

| Rule                | dom-script | playwright-fill | playwright-type | webmcp |
| ------------------- | ---------- | --------------- | --------------- | ------ |
| webmcp_call         | 0%         | 0%              | 0%              | 100%   |
| webdriver           | 100%       | 100%            | 100%            | 100%   |
| headless_user_agent | 100%       | 100%            | 100%            | 100%   |
| untrusted_events    | 100%       | 100%            | 100%            | 100%   |
| no_pointer_movement | 100%       | 0%              | 0%              | 100%   |
| instant_fill        | 100%       | 100%            | 0%              | 0%     |
| machine_typing      | 0%         | 0%              | 100%            | 0%     |
| any strong signal   | 100%       | 100%            | 100%            | 100%   |

What this already shows:

- Every scripted run set `navigator.webdriver`. Agents built on remote-control protocols may not
  (published tests of browsing agents found most look human), so this number is an upper bound.
- Playwright's `selectOption` dispatches untrusted events, so even "trusted" automation leaves
  `isTrusted: false` behind. The real question is how often people trip it through site scripts.
- `no_pointer_movement` misses Playwright's `click`, which moves the mouse first, and would flag
  keyboard and screen-reader users. It should never count on its own.
- No single behaviour signal catches every style. They only help in combination, which is why
  results should read "estimated" until human sessions give us a precision number.

## Next

1. Record human sessions for every person label, including keyboard and screen reader.
2. Record each browsing agent we can reach, as it runs for a person.
3. Re-run `analyze.mjs`, set thresholds where precision stays at or above 95%, and write the
   classification into the SDK's run events, with results marked "estimated" below those
   thresholds.
