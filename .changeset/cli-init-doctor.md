---
'stephook': minor
---

`stephook init` installs `@stephook/sdk` with the project's package manager, writes
`stephook.config.ts` if there is none, and prints how to start the SDK for the framework it finds (or
the script tag where there is no `package.json`). `stephook doctor` prints what is set up (Node, the
SDK, the config and site key, sign-in, the pulled file, Playwright) with no network request and no
token in its output.
