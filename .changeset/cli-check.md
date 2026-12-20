---
'stephook': minor
---

`stephook check [--file <path>] [--format text|json|sarif|prompt]` checks the pulled file against
the markers in the code, and fails when a live journey uses a `data-stephook-key` the code doesn't
have. It also validates the file, and warns about markers only drafts use, markers nothing uses,
`data-stephook-value` on form fields or holding what looks like personal data, and links: a journey
offered by link that fills a secret field fails, and a click before the first confirm or hash
routing with fragment links warns. Each check's level can be set under `checks` in
`stephook.config.ts`. It makes no network request and writes no file.

The marker search now also finds keys a script sets with `dataset.stephookKey = '…'` or
`setAttribute('data-stephook-key', '…')`.
