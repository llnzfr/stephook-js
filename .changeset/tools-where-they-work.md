---
'@stephook/sdk': minor
'@stephook/protocol': patch
---

A journey's WebMCP tool is offered only where it can do something. When the journey has a `start`, agents find the
tool on that page, and on any other page while a run of it goes on or a result is still owed. It follows client-side
routers as well as page loads. A journey with no `start` is offered on every page, as before.

Three faults in journeys that cross page loads are fixed:

- A run stopped at the click that led to the next page in any browser that keeps pages for the back button, which
  Chrome, Edge, Firefox and Safari do by default. The run now goes on, and going back no longer brings back an old one.
- An approval was lost when the site's own button loaded the next page, so the run never completed.
- An agent told to call again after a confirmation could not get the result once another page had loaded.

On a site that routes with `#`, a `waitFor` with a `url` is matched against the route inside the hash. A journey that
starts on `/` no longer takes every page for its start page when a link is opened.
