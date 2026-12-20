---
'@stephook/sdk': minor
---

`@stephook/sdk/testing` gains `provideJourneys(page, journeys)`: it hands a page's SDK fixture
journeys from a test, so an app can hold no journey code of its own. Journeys are registered when
`window.stephook` is set, on every page load, and on a page that is already open.
