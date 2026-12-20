---
'@stephook/protocol': minor
---

Briefs: the format, the text written from one, and the rules it must keep.

- `renderBrief(brief, journeys, site)` writes a brief as Markdown from a fixed template: one section
  for each journey the brief names, with its arguments, their rules and its link.
- `checkBrief` returns what keeps a brief from being written: a phrase that speaks to the agent
  (`briefBannedPhrases`), an address on another host, or a journey that is missing, not offered by
  link, or without a title or a start page.
- `brief.v0.json` is the JSON Schema of a brief.
- `validateBundle` now checks each brief of a bundle with `checkBrief`. A journey that is switched
  off or not offered by link is a warning; any other broken rule is an error.
