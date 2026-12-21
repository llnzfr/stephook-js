---
'@stephook/protocol': minor
'@stephook/sdk': minor
---

Every event says who the SDK takes the visitor to be: `agent` is `signed`, `declared`, `likely_agent` or `human`, with `agentName` when an agent names itself in its user agent. `run_ended` lists the signals behind it in `agentSignals`. The SDK reads only signals the browser gives anyway (automation flags, the user agent, a call to a journey's tool, and how input arrives), sets no trap and keeps no typed value. It is an estimate: only `webmcp` runs are an exact count of agents. The code that tells loads as its own chunk.
