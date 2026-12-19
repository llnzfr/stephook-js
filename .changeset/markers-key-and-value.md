---
'@stephook/protocol': minor
'@stephook/sdk': minor
---

Steps find elements by `data-stephook-key`, and by `data-stephook-value` where a key repeats.

- A step names a key, or `{ key, value }` to pick one element among those that share a key. A
  compiled step state keeps the `value`.
- A key is 1 to 64 lowercase letters, digits and hyphens. A step whose key can't name it (it
  starts with a digit or a hyphen) needs an `id`.
- Validation rejects a role and name, `data-step` and any other way of naming an element, with a
  message that says what to use.
- The SDK reads `data-stephook-key` on the page. `data-agent` is no longer read.
- The element's kind is checked before a step is performed and while a run waits at it. An element
  of the wrong kind, a missing key, or two separate visible elements where one is needed fail the
  step, and a `marker_error` event says what was looked for and what was found. Another element is
  never used instead.
- Radio buttons or checkboxes that share a key are one control for a `choose`. A `fill` can type
  into an element with `contenteditable`.
