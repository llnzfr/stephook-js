# @stephook/sdk

The StepHook runtime: it follows journeys on the page, whoever acts. Pre-release: names may change
before 1.0.

```ts
import { stephook } from '@stephook/sdk';
import getQuote from './journeys/get-quote';

stephook.on('event', (event) => console.log(event.type, event));
stephook.init({ siteKey: 'sk_live_abc123', journeys: [getQuote] });
```

The observer and the WebMCP driver are not built yet, so a journey is registered, and settings apply
to it, but nothing follows it or offers it to agents.

- **`init(options)`** starts the SDK. Only the first call counts. Options: `journeys`, `siteKey`,
  `environment` (defaults to `production`), `settingsUrl` for settings you host yourself,
  `publicKeys` if you sign them, and `debug`. Without a `siteKey` or a `settingsUrl` the SDK makes no network request.
- **`register(journey)`** adds a journey, before or after `init`, and returns a function that
  removes it. Ids are unique: the first journey with an id stays.
- **`on(type, handler)`** subscribes to one type of event, or to all of them with `event`, and
  returns a function that unsubscribes. Subscribe before `init` to hear what goes wrong in it.
- **Events** so far: `sdk_error` when something goes wrong inside the SDK, and `settings_rejected`,
  with a `reason`, when a settings file fails a check.
- **`debug`** checks each journey before it runs, skips one that is not valid, and logs errors and warnings.

On a server, `init` does nothing.

## How it fits together

`src/seams.ts` has the interfaces. All of it is internal.

- **The observer** is attached to every journey. It starts runs with `startRun()` and is the only
  one that sends them events.
- **A driver** is attached to the journeys whose `expose` lists it, and loads as its own chunk the
  first time one does. It gets a read-only view of the run and acts on the page, where the observer
  sees it.
- **The resolver** is the only way to read a lever. A text comes from the visit's variant, then
  settings, then the journey. Whether a confirmation is required comes from settings, then the
  journey.
- **Tool names** come from settings, then the journey's id with `_` for `-`. When two running
  journeys have the same name, the one registered first keeps its tool. The other is reported as an
  `sdk_error` and is observed without a tool until the names differ.
- **Settings** can stop the site (`paused`) or a journey (`enabled: false`). A stopped journey is
  detached from its drivers, then the observer, and its run stops. It is attached again when
  settings allow it.
- **Never breaks the page.** Each call into a part or a handler is caught and reported as an
  `sdk_error` event, once per error, and once per handler that throws. The event's `error` is
  whatever was thrown: check it before you send it anywhere.

## The WebMCP driver

`src/drivers/webmcp` offers each journey to agents as one [WebMCP](https://webmachinelearning.github.io/webmcp/)
tool. It is its own chunk, loaded when a journey exposes it.

- **The tool is the page.** A call fills, chooses and clicks the marked elements, one step at a
  time, with the events a person's input fires. It uses a control only when a person could: not while
  it is missing, hidden, disabled or covered. It never calls the site's API or code, and never
  changes the page in any other way.
- **The observer does the rest.** The driver reads the run to know what comes next, and waits for it
  to move. Without an observer, nothing happens after the first step.
- **What agents read** is the resolved name, title and descriptions, so settings change them. The
  tool is offered again when they do. An argument without a description gets its title, or its id.
- **Every call answers** with a `status`:

  | `status`                                        | What it means                                                                                                           |
  | ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
  | `succeeded`                                     | The goal was met. `results` has the `read` values and `report` the goal's.                                              |
  | `rejected`                                      | The site refused a value. `error` names the argument, with the site's own message. A corrected call goes on from there. |
  | `waiting_for_person`                            | The run is at a `confirm`. The tool never touches that control. A call after the person has answered goes on.           |
  | `handed_over`                                   | The person finishes the task on the page.                                                                               |
  | `failed`                                        | `error.kind` is `not_found`, `not_operable`, `timeout` or `unexpected`, with the step.                                  |
  | `person_declined`, `wrong_outcome`, `abandoned` | How the run ended.                                                                                                      |
  | `not_run`                                       | The page was left as it was. `error.kind` is `invalid_arguments`, `not_started`, `busy` or `cancelled`.                 |

- **Events**: `tool_registered` says whether the browser's own WebMCP answers (`native`) or the
  `polyfill`; `tool_unavailable` has a `reason`; `tool_call` has the `status`, and the `errorKind` and
  `step` of an error, never its message.
- **No WebMCP in the browser?** The [official polyfill](https://github.com/w3c-oss/webmcp-polyfill) is
  loaded, unmodified, as another chunk. Scripts and extensions that read the page's tools can then
  find them. WebMCP needs HTTPS or localhost.

To try it in Chrome, turn on `chrome://flags/#enable-webmcp-testing`, or start Chrome 159 with
`--enable-features=WebMCP`.

`src/drivers/connection.ts` is the seam for another protocol: `webmcp/connection.ts` is the only file
that names WebMCP's API.

## The statechart interpreter

`src/engine` runs the machine that `compileJourney` from `@stephook/protocol` makes from a
journey. It is internal: the SDK calls it through the `JourneyEngine` seam (`createMachine`, then
`send`, `subscribe`, `snapshot`, `restore` and `stop` on the run), so another interpreter could
stand in.

It reads only `stephook.machine/v0` and runs one fixed shape: one state per step, one timer per
state and the final outcomes. There are no parallel or history states and no dependencies.

- **One writer.** The observer holds the run and is the only one that sends events. A driver gets
  `run.view`, which has `snapshot` and `subscribe` and no way to change the run: it paces itself by
  the current state and acts on the page, where the observer sees it.
- **Events.** `done` (at a `read`, with the element's text as `value` when an agent will get it),
  `error` with a step error kind, `approve` and `decline` at a `confirm`, `seen` with the visible
  markers at a `branch`, then `goal.met`, `goal.failed` and `abandon` at any step. An event naming a
  step the run is not at is ignored. A step event carries `actor: 'webmcp'` when that driver
  performed the action, and no actor otherwise.
- **Steps that may be skipped.** A state marked `optional`, or `required: false`, still waits for
  its event. The observer sends `done` (or `approve`) once it sees the step was passed over.
- **Errors.** `rejected` keeps the run at its step with the site's message in `context.rejected`,
  so the input can be corrected. The message is for the driver to return to the agent: it goes as
  soon as the run moves, and must not be sent in an event. Every other kind ends the run as
  `failed`, with the kind and the marker in `context.error` and the step in `context.step`.
- **Outcomes.** A run ends in one of `succeeded`, `failed`, `person_declined`, `handed_over`,
  `abandoned` or `wrong_outcome`. After a `takeOver` the run still waits for the goal, and
  `context.handedOver` names the step, so a run the person finished is `succeeded` with it set.
- **Never breaks the page.** An error inside the interpreter is caught, reported once through the
  `report` option, and ends the run as `failed` with the kind `unexpected` and `internal: true`. A
  subscriber's error is reported, and the other subscribers and the run carry on.
- **Snapshots.** `snapshot()` is plain JSON; `restore()` continues a run of the same machine (same
  format and journey hash), its timer with the time it had left.

## Settings

`src/settings` fetches the settings file and decides whether to apply it. It is internal, and
`init` starts it: `createSettingsClient(options)`, then `get`, `subscribe`, `source`,
`version` and `refresh` on the client, and `isStopped(settings, journeyId)`.

- **Never waits.** The client starts with the copy saved on an earlier page, or with the defaults in
  code. `refresh()` fetches the file in the background, with 3 seconds to arrive. `source` says
  which is in use: `stephook` (a fetched file), `saved` or `defaults`.
- **Two signatures.** A file is signed over its exact bytes with ES256 and ML-DSA-65. Every browser
  checks ES256. One whose own WebCrypto has ML-DSA-65 checks that too, and then both must verify.
  No cryptography library is loaded. The check is a separate chunk, loaded when a file arrives.
- **Rejected files change nothing.** A bad or missing signature, an unknown key, another site or
  environment, a wrong shape or a version lower than one already applied is reported once through
  `onRejected`, and the settings in use stay.
- **No site key, no request.** Without a `siteKey` or a `settingsUrl` nothing is fetched or read.
- **Self-hosted.** A file at `settingsUrl` is plain JSON, unless `publicKeys` is given: then it must
  be signed with them. `@stephook/sdk/sign` makes the keys (`createSettingsKeys`) and signs a file
  (`signSettings`), on Node 24.7 or later.

StepHook's own public keys are not in the SDK yet, so a file from StepHook is rejected as
`unknown_key` for now.

### Post-quantum ready

ES256 is not safe against a large quantum computer, and ML-DSA-65 is designed to be. **The
ML-DSA-65 signature protects only visitors whose browser checks it natively.** In the others, ES256
is the only check, so a quantum computer that can forge ES256 could forge a file for them.

`settingsVerifiers` in `src/settings/verify.ts` maps each `alg` to the code that checks it:

- A browser that gains ML-DSA-65 starts to require it by itself, with no new release.
- Once every browser has it, a release removes its `isSupported`, and ML-DSA-65 is required
  everywhere. Files already carry both signatures, so nothing else changes.
- Another algorithm is another entry. A signature that an SDK has no key for is ignored, so files
  can carry it before the release that requires it.

The SDK's keys and the browser decide what is required, never the file, so a file can't ask for
less. A site that gives only ES256 keys in `publicKeys` needs only that signature.
