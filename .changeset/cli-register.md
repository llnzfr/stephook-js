---
'stephook': minor
---

`stephook register [--dry-run]` reports the repository's `data-stephook-key` markers to the linked
site, so they appear on the dashboard's Elements page. A plain text search finds literal keys in any
framework or template, respects `.gitignore` and skips dependencies and build output. It sends each
key, whether it marks rows (an element with it also has `data-stephook-value`), and up to 20
relative file paths: no file contents, marker values, absolute paths or repository address.
`--dry-run` prints the keys and makes no request.
