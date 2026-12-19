# @stephook/sdk

## 0.1.0

### Minor Changes

- [#8](https://github.com/stephook/stephook-js/pull/8) [`c53a7f9`](https://github.com/stephook/stephook-js/commit/c53a7f9e5d6790bc3f940a6880da36297585cb0c) Thanks [@spandrelsys](https://github.com/spandrelsys)! - A journey is offered to agents only when its `expose`, or settings, list a driver. Its tool's name
  and description come from settings, then from the journey's `tool`. An exposed journey with neither
  is observed but not offered, and the SDK reports an `sdk_error`.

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

- [#13](https://github.com/stephook/stephook-js/pull/13) [`f1ecf1c`](https://github.com/stephook/stephook-js/commit/f1ecf1c57d58fd9e8333ab4edc879762f749b016) Thanks [@spandrelsys](https://github.com/spandrelsys)! - The observer: it turns what happens on marked elements into step events, whoever acts, reports typed
  step errors, and watches for the goal. New events: `run_started`, `step` and `run_ended`. It never
  writes to the page.

- [#27](https://github.com/stephook/stephook-js/pull/27) [`881d0b1`](https://github.com/stephook/stephook-js/commit/881d0b1175edd18964b7359003a207849eafb9fd) Thanks [@spandrelsys](https://github.com/spandrelsys)! - One package, separate entry points: `@stephook/sdk/browser` is the runtime, `@stephook/sdk/server`
  holds server helpers and throws if loaded in a page, and the package root exports types only.
  `dist/browser.global.js` is a self-contained script-tag build that reads its site key from
  `data-site-key`, for sites without a build step. Import `stephook` from `@stephook/sdk/browser`.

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

- [#16](https://github.com/stephook/stephook-js/pull/16) [`57eb4ec`](https://github.com/stephook/stephook-js/commit/57eb4ec9c8487470e4a89288f7a40e3af60ea08c) Thanks [@spandrelsys](https://github.com/spandrelsys)! - A copied marker can't take an agent's input or the user's approval. If two separate elements with
  a step's marker are visible, the WebMCP driver uses neither and a `read` returns neither: the step
  fails as `not_operable`. A confirmation counts only inside the one element with its marker.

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

- [#9](https://github.com/stephook/stephook-js/pull/9) [`17885c1`](https://github.com/stephook/stephook-js/commit/17885c1e15c107ec6a6f38068587f448eb7e98a6) Thanks [@spandrelsys](https://github.com/spandrelsys)! - The SDK's shell: `stephook.init`, `stephook.register` and `stephook.on`, running on the statechart
  engine and the settings client, with the seams for the observer and agent drivers. Two journeys with
  the same tool name are reported, and only the first is offered to agents.

- [#10](https://github.com/stephook/stephook-js/pull/10) [`629bda5`](https://github.com/stephook/stephook-js/commit/629bda5183a5dd36d1c039c917d90bb1eafe8572) Thanks [@spandrelsys](https://github.com/spandrelsys)! - The settings file, which changes what agents see without a release. `@stephook/protocol` has its
  types, `settings.v0.json` and `validateSettings`. `@stephook/sdk/sign` has `createSettingsKeys` and
  `signSettings`, which signs with ES256 and ML-DSA-65. Every page checks ES256, and a browser with
  native ML-DSA-65 requires that signature too.

- [#15](https://github.com/stephook/stephook-js/pull/15) [`d53bad6`](https://github.com/stephook/stephook-js/commit/d53bad6681162df52120386f3942fc6d361fe97c) Thanks [@spandrelsys](https://github.com/spandrelsys)! - The settings saved in the browser are checked like a fetched file: they keep their signatures, and
  until those are verified they can only stop journeys. A saved copy that a script on the page changed
  is ignored, and can't block a later file.

- [#12](https://github.com/stephook/stephook-js/pull/12) [`0ac3b59`](https://github.com/stephook/stephook-js/commit/0ac3b592e68340ea78fb586b813859ec913cb8e6) Thanks [@spandrelsys](https://github.com/spandrelsys)! - The WebMCP driver: each journey that exposes `webmcp` is offered to agents as one tool, which acts
  only through the page's own controls. A value the site refuses comes back to the agent with the
  site's message, and a corrected call goes on from there. Where the browser has no WebMCP, the
  official polyfill is loaded.

### Patch Changes

- [#30](https://github.com/stephook/stephook-js/pull/30) [`74e7c1e`](https://github.com/stephook/stephook-js/commit/74e7c1e2417937c8df5df20cf86eece523ed57d3) Thanks [@spandrelsys](https://github.com/spandrelsys)! - `expose` lists adapters, not drivers: the type is now `Adapter` and the list `adapters`, and the
  schema descriptions and errors say "adapter". `Driver` and `drivers` remain as deprecated aliases.

- [#34](https://github.com/stephook/stephook-js/pull/34) [`a7cd74e`](https://github.com/stephook/stephook-js/commit/a7cd74ec13b00324f1d40e7b0c6472a100264903) Thanks [@spandrelsys](https://github.com/spandrelsys)! - Without a site key or a settings URL, the SDK makes no network request, to StepHook or anyone else,
  and events go only to `stephook.on` handlers. A test now checks this in Chromium, Firefox and
  WebKit.
- Updated dependencies [[`74e7c1e`](https://github.com/stephook/stephook-js/commit/74e7c1e2417937c8df5df20cf86eece523ed57d3), [`5e6f3ba`](https://github.com/stephook/stephook-js/commit/5e6f3bad0c9e6daa2a76bba193fb842fec2716f5), [`14d6849`](https://github.com/stephook/stephook-js/commit/14d684996d214adea9315dcd81daab58c13c0c43), [`c72022e`](https://github.com/stephook/stephook-js/commit/c72022eab8cec3cdd823ca3cede3b4eb02553699), [`e5f9e43`](https://github.com/stephook/stephook-js/commit/e5f9e433989c62fec1dd91ea735084ec7657d0de), [`1bfd505`](https://github.com/stephook/stephook-js/commit/1bfd50560f61ac2fec28ec26a738d31ccc177f46), [`2337a5e`](https://github.com/stephook/stephook-js/commit/2337a5e1dbb3a866e6e4f297c06b2d52f7f70002), [`c3d0bf0`](https://github.com/stephook/stephook-js/commit/c3d0bf032b9b78064d902541c953126c851dd8c7), [`84d6ada`](https://github.com/stephook/stephook-js/commit/84d6ada800bdae945c12c5fb2d397530c1b52d6a), [`fcead7d`](https://github.com/stephook/stephook-js/commit/fcead7da36c5b129a9e8164879fe69573d88a863), [`a844036`](https://github.com/stephook/stephook-js/commit/a8440360afe2494bd90eaae4dd82f861e886b2d1), [`629bda5`](https://github.com/stephook/stephook-js/commit/629bda5183a5dd36d1c039c917d90bb1eafe8572)]:
  - @stephook/protocol@0.1.0
