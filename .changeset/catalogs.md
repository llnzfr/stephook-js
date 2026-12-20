---
'@stephook/protocol': minor
'@stephook/sdk': minor
---

Catalogs: an argument can take the public id of one of the site's items.

- A `choose` step can name a catalog with `from`. The argument is then an item's public id, and the
  option picked is the one whose `data-stephook-value` is that id. Neither the words an option shows
  nor its form value are matched. A compiled `choose` state keeps `from`.
- `validateBundle` rejects a `from` that names no catalog of the bundle.
- A link with an id no option has picks nothing. It waits at that step for the user, and a
  `partial_fill` event lists the argument under `invalid`.
- A brief says, for each such argument, which page lists the items and that each item's id is in
  `data-stephook-value`. `renderBrief` takes the site's `catalogs`, and `checkBrief` has a new rule,
  `unknown_catalog`.
