---
'@stephook/sdk': minor
---

A copied marker can't take an agent's input or the person's approval. If two separate elements with
a step's marker are visible, the WebMCP driver uses neither and a `read` returns neither: the step
fails as `not_operable`. A confirmation counts only inside the one element with its marker.
