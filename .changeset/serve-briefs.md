---
'@stephook/sdk': minor
---

`@stephook/sdk/server` has its first helper: `brief(request, { siteKey, prefix, ttlSeconds, endpoint })`
serves a site's briefs from one route on its own domain.

- It takes a standard `Request` and returns a standard `Response`, and uses nothing else, so the
  same function runs in Next.js, Astro, SvelteKit, Remix, Hono, a worker, Deno, Bun and Node.
- A brief is fetched from StepHook, kept in memory for a minute, and asked for again with its
  `ETag`. If StepHook can't be reached, the last good copy is served.
- It answers `text/plain; charset=utf-8` with `nosniff`, `404` for an unknown or switched-off brief,
  `405` for a method other than `GET` and `HEAD`, and `502` when there is no copy to serve.
- The placeholder export `entry` is gone.
