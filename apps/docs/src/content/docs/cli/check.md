---
title: Check journeys against your code
description: Fail CI when a live journey uses a marker your code no longer has.
sidebar:
  order: 3
---

```sh
npx stephook check
```

Checks the file that `stephook pull` wrote, `.stephook/bundle.json`, against the markers in your
code. To check another file, pass it with `--file`; then no account is needed. The check reads
only: it makes no network request and writes no file.

It fails, with a non-zero exit code, when a journey that is live uses a `data-stephook-key` that is
not in your code. A journey is live when it is published, not killed and not switched off. Use it in
CI after a pull:

```yaml
- run: npx stephook pull
  env:
    STEPHOOK_TOKEN: ${{ secrets.STEPHOOK_TOKEN }}
- run: npx stephook check
```

## What it checks

| Check                       | Level | Finds                                                                                                      |
| --------------------------- | ----- | ---------------------------------------------------------------------------------------------------------- |
| `bundle-invalid`            | error | A journey, catalog, brief or setting in the file that isn't valid.                                         |
| `bundle-advice`             | warn  | Something valid but worth fixing, such as a setting for a journey that doesn't exist.                      |
| `marker-missing`            | error | A key that a live journey or catalog uses and your code doesn't have. It names the journey and the step.   |
| `draft-marker-missing`      | warn  | The same, for a key that only drafts and switched-off journeys use.                                        |
| `marker-unused`             | warn  | A key in your code that no journey or catalog uses yet.                                                    |
| `value-on-field`            | warn  | `data-stephook-value` on a form field. A value names a row the user picks, never what the user types.      |
| `value-personal`            | warn  | A `data-stephook-value` that looks like an email address or a long number. A value is a public id.         |
| `link-secret-field`         | error | A journey offered by link that fills a password, payment or one-time-code field. A link never carries one. |
| `link-click-before-confirm` | warn  | A journey offered by link that clicks before its first confirm. Check the click can't submit anything.     |
| `link-hash-routing`         | warn  | Your site seems to route with `#`, but your settings write links to journeys as fragments.                 |

The search for markers is the one [`register`](/cli/register/#how-the-search-works) uses: plain
text, the same in any framework, over the files git tracks. A key must be written out in full.

## Change a check's level

Set a check to `off`, `warn` or `error` under `checks` in `stephook.config.ts`, for example
`checks: { 'marker-unused': 'off' }`.

## Output

`--format` sets what it prints:

- `text`, the default: one line per finding, with the file and line where there is one.
- `json`: `{ findings, summary }`, for scripts.
- `sarif`: SARIF 2.1.0, which GitHub code scanning reads.
- `prompt`: a request to paste into your coding agent, filled in from a fixed template. It asks the
  agent to change only the markup the findings name.
