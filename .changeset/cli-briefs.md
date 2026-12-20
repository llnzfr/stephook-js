---
'stephook': minor
---

Briefs in the CLI. `stephook brief [slug]` prints a brief as the site serves it, or lists the
briefs. `stephook dev` also serves each brief at the site's brief prefix (`/steps`, or
`briefPrefix` in `stephook.config.ts`), and takes `--host` to point a brief's links at a
development server. `stephook doctor` warns when a journey starts under the brief prefix, and with
`--url` checks that the site's robots.txt lets agents read briefs. `stephook init` prints the
`brief()` route for Next.js, Astro, SvelteKit and Remix.
