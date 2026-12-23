---
'@stephook/protocol': minor
'@stephook/sdk': patch
'stephook': patch
---

The rules about a journey are written once, in `@stephook/protocol`: `isStopped`, `exposeOf`, `isSecret`,
`markersOf`, `isLoopback`, `originOf`, `kindsOf` and `locatorOf`. The SDK and the CLI use them, which fixes three
faults in the CLI:

- `stephook brief`, `stephook dev` and the lines for `llms.txt` treat every brief of a site that is stopped as a
  whole as not served, as the site does.
- The MCP `context` tool, when it reads the pulled file, says a journey is `off` while the whole site is stopped.
- The same tool lists every marker a journey uses, those of its branches, approvals and goal included.
