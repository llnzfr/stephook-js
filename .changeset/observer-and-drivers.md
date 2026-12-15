---
'@stephook/protocol': minor
---

The journey format follows the observer and driver model. `targets` is gone: `expose` lists the
drivers that offer a journey to agents (default `['webmcp']`, `[]` for observed only). Keyed text
is a plain string, read by agents only. A `confirm` step names the marker of the site's own
confirmation control and may declare a `level`: `ask` (the default), `passkey` or `out-of-band`.

An argument's title is keyed `<journey>.<step>.title`, after its field (it was `.label`).
