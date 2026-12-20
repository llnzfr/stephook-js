# stephook

The StepHook command line. Sign in, link your site, register your markers and pull its published journeys for local work
and CI.

Pre-release: commands and files may change before 1.0.

```sh
npx stephook init     # installs the SDK and writes stephook.config.ts
npx stephook login    # sign in or sign up in your browser; adds your first site
npx stephook link     # writes the site key into stephook.config.ts
npx stephook register # reports the data-stephook-key markers in your code
npx stephook pull     # writes the published journeys to .stephook/bundle.json
npx stephook check    # fails when a live journey uses a marker your code lacks
npx stephook dev      # serves the pulled journeys and briefs on localhost
npx stephook brief    # prints a brief as your site serves it
npx stephook doctor   # what is set up, safe to paste into an issue
npx stephook whoami
npx stephook logout
```

Journeys are written in the StepHook dashboard, never in your repository, so no command uploads
one. `pull` is the only command that writes data, and pulled files are never committed. In CI, set
`STEPHOOK_TOKEN` to a site token from the dashboard.

The CLI calls StepHook only when a command asks for it. It has no dependencies beyond Node 22.18 or
later.

Documentation: https://docs.stephook.com/cli/

## License

Apache-2.0
