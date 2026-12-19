---
'@stephook/protocol': minor
'@stephook/sdk': minor
---

A run records how the journey went and whether its goal was met, as two separate facts.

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
