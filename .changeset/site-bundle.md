---
'@stephook/protocol': minor
'@stephook/sdk': minor
---

A site's journeys now come from StepHook, in one signed file: the site bundle.

- **`SiteBundle`** in `@stephook/protocol`: a site's journeys, catalogs and briefs, their settings
  and what is stopped, with the number of the release (`version`, which only goes up) and a hash of
  the content (`configHash`). `validateBundle` checks one, and `bundle.v0.json` is its JSON Schema.
  They replace the settings file, `validateSettings` and `settings.v0.json`.
- **Settings are part of the bundle.** `Settings` is now `{ links, journeys }`. The site, the
  environment, the version and the date are the bundle's. `paused` is gone: `killed.site` stops
  every journey, and `killed.journeys` stops the ones it lists.
- **With a `siteKey`, the SDK loads the bundle** from
  `https://cdn.stephook.com/v1/<siteKey>/bundle.json`, checks its signatures, and registers its
  journeys. A page needs no journey in its own code. A later bundle removes the journeys it no
  longer has and replaces the ones that changed.
- **The last good copy** is saved in the browser with its signatures and checked again on each
  page, so journeys keep running when StepHook can't be reached. Until it is checked, a saved copy
  can only stop journeys.
- **`init` no longer takes `environment`, `settingsUrl` or `publicKeys`.** A site key belongs to one
  environment, and production bundles come only from StepHook.
- **`bundleUrl`**, for development: a bundle served from your own machine. It is used, unsigned,
  only with `debug` on and on a page that is itself on `localhost`.
- In `@stephook/sdk/sign`, `createSettingsKeys` and `signSettings` are now `createBundleKeys` and
  `signBundle`.
