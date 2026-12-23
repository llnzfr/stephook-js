---
'stephook': patch
---

`stephook logout` cancels the token on StepHook before it removes it from the machine. If StepHook does not confirm, it says so and exits with 1.
