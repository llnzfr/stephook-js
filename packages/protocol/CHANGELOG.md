# @stephook/protocol

## 0.1.0

### Minor Changes

- [#17](https://github.com/stephook/stephook-js/pull/17) [`5e6f3ba`](https://github.com/stephook/stephook-js/commit/5e6f3bad0c9e6daa2a76bba193fb842fec2716f5) Thanks [@spandrelsys](https://github.com/spandrelsys)! - `@stephook/protocol/validate` no longer depends on Ajv, which brought four more packages to every
  site. It also works on a page whose Content Security Policy blocks `eval`, so `debug` does too.

- [#8](https://github.com/stephook/stephook-js/pull/8) [`14d6849`](https://github.com/stephook/stephook-js/commit/14d684996d214adea9315dcd81daab58c13c0c43) Thanks [@spandrelsys](https://github.com/spandrelsys)! - A journey's `id` is its stable key and its `title` is free text for people. `isJourneyId` and
  `toolId` work with these names, and `JourneyEventIdentity` types the fields that tie an event to a
  journey, version, run and step.

- [#23](https://github.com/stephook/stephook-js/pull/23) [`c72022e`](https://github.com/stephook/stephook-js/commit/c72022eab8cec3cdd823ca3cede3b4eb02553699) Thanks [@spandrelsys](https://github.com/spandrelsys)! - A journey has one user, and the format no longer says whether that is a person or an agent.

  - The `takeOver` step is gone. A step only the account holder can pass is a `confirm` on the site's
    own control, with a `level`. A `confirm` has no `text`.
  - `tool: { name, description }` replaces the journey's `description` and `toolName`. There is no
    name made from the id. `title` stays, as plain text for people.
  - `expose` defaults to nothing. A journey that lists a driver in `expose` needs a `tool`.
  - Settings change only `tool.name` and `tool.description` as text, and can now set `expose`.
    `listKeys`, keyed text and the machine states' `keys` are gone.

  Each removed field fails validation with a message that says what to use instead.

- [#6](https://github.com/stephook/stephook-js/pull/6) [`e5f9e43`](https://github.com/stephook/stephook-js/commit/e5f9e433989c62fec1dd91ea735084ec7657d0de) Thanks [@spandrelsys](https://github.com/spandrelsys)! - `compileJourney(journey)` compiles a journey to a statechart in StepHook's own machine format,
  `stephook.machine/v0`, published as `machine.v0.json`. Each step is a state with the same closed
  set of error exits (`stepErrorKinds`): `rejected` returns to the step, the others end the run as
  `failed`. Also `coerceRead`,
  `hashJourney`, `outcomes` and `defaultTimeouts`. A step id can no longer be `goal` or an outcome's
  name, and a `read` schema's type must be one a page's text can become.

- [#44](https://github.com/stephook/stephook-js/pull/44) [`1bfd505`](https://github.com/stephook/stephook-js/commit/1bfd50560f61ac2fec28ec26a738d31ccc177f46) Thanks [@spandrelsys](https://github.com/spandrelsys)! - Steps find elements by `data-stephook-key`, and by `data-stephook-value` where a key repeats.

  - A step names a key, or `{ key, value }` to pick one element among those that share a key. A
    compiled step state keeps the `value`.
  - A key is 1 to 64 lowercase letters, digits and hyphens. A step whose key can't name it (it
    starts with a digit or a hyphen) needs an `id`.
  - Validation rejects a role and name, `data-step` and any other way of naming an element, with a
    message that says what to use.
  - The SDK reads `data-stephook-key` on the page. `data-agent` is no longer read.
  - The element's kind is checked before a step is performed and while a run waits at it. An element
    of the wrong kind, a missing key, or two separate visible elements where one is needed fail the
    step, and a `marker_error` event says what was looked for and what was found. Another element is
    never used instead.
  - Radio buttons or checkboxes that share a key are one control for a `choose`. A `fill` can type
    into an element with `contenteditable`.

- [#5](https://github.com/stephook/stephook-js/pull/5) [`2337a5e`](https://github.com/stephook/stephook-js/commit/2337a5e1dbb3a866e6e4f297c06b2d52f7f70002) Thanks [@spandrelsys](https://github.com/spandrelsys)! - The journey format follows the observer and driver model. `targets` is gone: `expose` lists the
  drivers that offer a journey to agents (default `['webmcp']`, `[]` for observed only). Keyed text
  is a plain string, read by agents only. A `confirm` step names the marker of the site's own
  confirmation control and may declare a `level`: `ask` (the default), `passkey` or `out-of-band`.

  An argument's title is keyed `<journey>.<step>.title`, after its field (it was `.label`).

- [#49](https://github.com/stephook/stephook-js/pull/49) [`c3d0bf0`](https://github.com/stephook/stephook-js/commit/c3d0bf032b9b78064d902541c953126c851dd8c7) Thanks [@spandrelsys](https://github.com/spandrelsys)! - One function now performs a journey for every way in, and every run records what drove it.

  - **`stephook.journey(id).perform(args, options?)`** does a journey's steps on the real page. It
    checks `args` first and touches nothing when they are wrong, waits at a `confirm` for the user to
    answer on the site's own control, and resolves with the run's path as `status`, its `goal`, the
    `read` values, the goal's `report` and any error. It never rejects. `options.signal` stops the
    call and leaves the run. New types: `JourneyHandle`, `PerformOptions`, `PerformResult`,
    `PerformStatus`, `PerformError` and `PerformErrorKind`.
  - The code that performs is a file of its own, loaded the first time a journey is performed. The
    WebMCP adapter calls it and no longer carries it.
  - **Channel.** `run_started`, `step`, `run_ended` and `marker_error` carry `channel`: `page`,
    `webmcp`, `url`, `bot` or `test` (`runChannels`, `RunChannel`, `PerformChannel`). `perform` runs
    as `bot` unless `options.channel` is `test`.
  - A `step` event's `actor` is now the channel that did the step, or `page` when it was done on the
    page itself. `run_ended` no longer has an `actor`.
  - New error kinds for a call that did not run: `not_registered` and `turned_off`. A tool call cut
    short because its journey was turned off now answers `turned_off`, not `cancelled`.

- [#2](https://github.com/stephook/stephook-js/pull/2) [`84d6ada`](https://github.com/stephook/stephook-js/commit/84d6ada800bdae945c12c5fb2d397530c1b52d6a) Thanks [@spandrelsys](https://github.com/spandrelsys)! - The journey format: types, `defineJourney`, `validateJourney`, `collectArgs` and the published JSON
  Schema.

- [#5](https://github.com/stephook/stephook-js/pull/5) [`fcead7d`](https://github.com/stephook/stephook-js/commit/fcead7da36c5b129a9e8164879fe69573d88a863) Thanks [@spandrelsys](https://github.com/spandrelsys)! - The eighth step kind, `read`: it returns a visible marked element's value to the agent.
  `collectResults(journey)` gathers the `read` steps into the tool's output schema.

- [#46](https://github.com/stephook/stephook-js/pull/46) [`a844036`](https://github.com/stephook/stephook-js/commit/a8440360afe2494bd90eaae4dd82f861e886b2d1) Thanks [@spandrelsys](https://github.com/spandrelsys)! - A run records how the journey went and whether its goal was met, as two separate facts.

  - **Path:** `completed`, `declined`, `abandoned` or `failed` (`runPaths`, `RunPath`). These are the
    machine's final states. `completed` means every required step on the branch taken was finished.
  - **Goal:** `met`, `not_met` or `unknown` (`runGoals`, `RunGoal`), in the run's `context.goal`.
  - Meeting the goal never ends a run early. It is recorded at whatever step the run is at, and the
    run ends once its steps are done.
  - The outcomes `succeeded`, `person_declined`, `handed_over`, `abandoned` and `wrong_outcome`, the
    `goal_after_handover` state and the handover timeout are gone. `outcomes`, `Outcome` and
    `HANDOVER_STATE` are no longer exported.
  - `run_ended` carries `path` and `goal` in place of `outcome`. A tool call answers with the path as
    its `status` and a `goal`, and `tool_call` carries both.
  - Fixed: a response that failed the goal ended the run at once. It is now recorded as `not_met`
    and the run goes on, so a corrected form sent again can still meet the goal.
  - Fixed: an optional `read` failed the run when its element never appeared. It is now skipped.

  Success is not stored. It is a view of the two facts: the goal was met, or the path was completed
  and the goal met.

- [#10](https://github.com/stephook/stephook-js/pull/10) [`629bda5`](https://github.com/stephook/stephook-js/commit/629bda5183a5dd36d1c039c917d90bb1eafe8572) Thanks [@spandrelsys](https://github.com/spandrelsys)! - The settings file, which changes what agents see without a release. `@stephook/protocol` has its
  types, `settings.v0.json` and `validateSettings`. `@stephook/sdk/sign` has `createSettingsKeys` and
  `signSettings`, which signs with ES256 and ML-DSA-65. Every page checks ES256, and a browser with
  native ML-DSA-65 requires that signature too.

### Patch Changes

- [#30](https://github.com/stephook/stephook-js/pull/30) [`74e7c1e`](https://github.com/stephook/stephook-js/commit/74e7c1e2417937c8df5df20cf86eece523ed57d3) Thanks [@spandrelsys](https://github.com/spandrelsys)! - `expose` lists adapters, not drivers: the type is now `Adapter` and the list `adapters`, and the
  schema descriptions and errors say "adapter". `Driver` and `drivers` remain as deprecated aliases.
