# Docs site

The source of docs.stephook.com, built with [Astro Starlight](https://starlight.astro.build).

```sh
pnpm --filter @stephook/docs... build   # builds the packages the docs use, then the site
pnpm --filter @stephook/docs dev        # drafts included
```

- **Pages** are in `src/content/docs`, one folder per section. A new page appears in the sidebar by
  itself; `sidebar.order` places it. The sections themselves are listed in `src/sections.mjs`.
- **Drafts.** A page for something that hasn't shipped has `draft: true` in its front matter. It shows
  in `dev` and is left out of the production build.
- **Code samples** are files in `src/samples`, imported into pages with `?raw`. CI type-checks them and
  validates every journey.
- **Brand** colours and fonts are in `src/styles/tokens.css`.
