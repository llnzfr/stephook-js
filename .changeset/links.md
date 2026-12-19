---
'@stephook/protocol': minor
'@stephook/sdk': minor
---

A journey can be offered by link: a page opened with the journey's values after the `#` is filled
in, as far as the first confirmation.

- **`expose: ['url']`**, and a new `start` on a journey: the path of the page it starts on, such as
  `/book`. Validation needs `start` and `tool` for a journey offered by link, rejects an argument
  named `journey` or `via`, and rejects a journey that changes something and has a way through it
  with no `confirm`. `intentWrites(intent)` says whether an intent changes something.
- A link is `/book#sh.journey=<id>&sh.<argument>=<value>`, or `/#/book?sh.journey=…` on a site that
  routes with `#`. The SDK reads both, then takes the `sh.` names out of the address bar and leaves
  the rest of the hash and the history entry's state as they were.
- **A link never submits.** It stops at the first `confirm`, even one that settings make not
  required. It fills every value that is right, waits at a field the user has to fill, and never
  fills a field for a password, a payment detail or a one-time code.
- New events: `link_opened` (with the names of the arguments that were missing, invalid or for a
  secret field, and a count of unknown names), `link_value_ignored`, `link_performed` and
  `link_ignored` with a `reason`. None holds a value or the link. Runs have `channel: 'url'`.
- A link's values for later pages cross a page load with the run, in the tab's `sessionStorage`,
  until the link is done. A value whose schema has `format: 'password'` or `writeOnly`, or whose
  field takes a secret, is never kept.
- Settings can say how a site's links are written: `links: 'fragment' | 'hash-route'`. A page reads
  both whatever it says.
- The code that acts on a link is a chunk of its own, loaded only where a journey is offered by
  link.
- The script tag is one file with every part in it, so it now has a size limit of its own, 25 kB
  gzipped. What the npm build loads on every page keeps its limit of 20 kB.
