---
'@stephook/protocol': minor
'@stephook/sdk': minor
---

Targeting by agent. A journey's settings may carry `targeting`, an ordered list of rules that match a visitor's class (and, for `signed` and `declared`, an agent's name) and say whether agents' ways in offer the journey, and `variants`, other descriptions of its tool for a rule to give. Kill switches come first, then the first matching rule, then the journey's own settings. A rule never changes the tool's name, a step or a confirmation, and the observer records runs whatever a rule says. Events about a journey carry the `rule` that matched and its `variant`. The SDK waits to offer tools until it knows who the visitor is, and applies the rules again when that changes.
