---
'stephook': minor
---

`stephook dev [--file <path>] [--port <number>]` serves the pulled file at
`http://localhost:4319/bundle.json` for the SDK's `bundleUrl`, so a draft can be tried on a page on
this machine before it is published. It listens on `127.0.0.1` only, lets only pages on this machine
read the file, and reads the file again on each request.
