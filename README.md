<picture>
  <source media="(prefers-color-scheme: dark)" srcset="apps/docs/src/assets/logo-dark.svg" />
  <img src="apps/docs/src/assets/logo-light.svg" alt="StepHook" width="240" />
</picture>

# stephook-js

[![OpenSSF Scorecard](https://api.securityscorecards.dev/projects/github.com/stephook/stephook-js/badge)](https://scorecard.dev/viewer/?uri=github.com/stephook/stephook-js)

The open-source packages for StepHook. Nothing is released yet.

| Package                                   | What it is                                            |
| ----------------------------------------- | ----------------------------------------------------- |
| [`@stephook/protocol`](packages/protocol) | The journey format: types, JSON Schema and validator. |
| [`@stephook/sdk`](packages/sdk)           | The runtime: `init`, the statechart and settings.     |
| [`@stephook/cli`](packages/cli)           | The command line: sign in, register markers, pull.    |

The docs site is in [`apps/docs`](apps/docs).

## Support

[Browsers and agents](https://docs.stephook.com/reference/browsers-and-agents/) says what is tested,
how long a version is supported and how deprecations are announced.

## Working here

Needs Node 26 (see `.nvmrc`) and pnpm.

```sh
pnpm install
pnpm lint
pnpm format:check
pnpm typecheck
pnpm build
pnpm test
```

See [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

## License

[Apache-2.0](LICENSE)
