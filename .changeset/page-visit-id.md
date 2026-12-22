---
'@stephook/protocol': minor
'@stephook/sdk': minor
---

Every event carries `pageVisitId`: a random id the SDK makes once for each load of a page, the same on every event from that load. It says which events came from one visit to a page, so that a journey started again on the same page can be told from a second visit. It is not stored in the browser, so the next page load has another, and it says nothing about the person. The field is optional in the format, so events from older SDKs stay valid.
