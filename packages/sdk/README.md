# @stephook/sdk

The StepHook runtime: it follows journeys on the page, whoever acts. Pre-release: nothing here is
public API yet. The SDK shell (`init`, the observer, the drivers, settings) comes next.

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

`src/settings` fetches the settings file and decides whether to apply it. It is internal until the
SDK shell wires it in: `createSettingsClient(options)`, then `get`, `subscribe`, `source`,
`version` and `refresh` on the client, and `isStopped(settings, journeyId)`.

- **Never waits.** The client starts with the copy saved on an earlier page, or with the defaults in
  code. `refresh()` fetches the file in the background, with 3 seconds to arrive. `source` says
  which is in use: `stephook` (a fetched file), `saved` or `defaults`.
- **Signed.** A file is signed over its exact bytes with ES256, which every browser checks with its
  own WebCrypto. The code that checks it is a separate chunk, loaded when a file arrives.
- **Rejected files change nothing.** A bad or missing signature, an unknown key, another site or
  environment, a wrong shape or a version lower than one already applied is reported once through
  `onRejected`, and the settings in use stay.
- **No site key, no request.** Without a `siteKey` or a `settingsUrl` nothing is fetched or read.
- **Self-hosted.** A file at `settingsUrl` is plain JSON, unless `publicKeys` is given: then it must
  be signed with them. `@stephook/sdk/sign` makes the keys (`createSettingsKeys`) and signs a file
  (`signSettings`).

StepHook's own public keys are not in the SDK yet, so a file from StepHook is rejected as
`unknown_key` for now.

### Post-quantum ready

ES256 is not safe against a large quantum computer. No such computer exists today, and a settings
file is public and replaced often, so the risk is a forged file in the future, not one read later.
The format is ready for a post-quantum signature such as ML-DSA, and adding it breaks nothing:

1. `settingsVerifiers` in `src/settings/verify.ts` maps each `alg` to the code that checks it. A new
   algorithm is one more entry.
2. Signing adds the second signature to every file. SDK versions already in use have no key for it,
   so they ignore it and keep checking ES256.
3. The next SDK release carries a key for the new algorithm. From then on it requires **both**
   signatures. The keys decide what is required, never the file, so a file can't ask for less.

Files keep their ES256 signature for as long as SDK versions that need it are in use. A site that
signs its own files moves when it adds a key to `publicKeys`.

ML-DSA comes when browsers in common use check it themselves, or through a library with an
independent audit.
