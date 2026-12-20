---
'stephook': minor
---

The first release of the CLI, the unscoped `stephook` package.

- `stephook login` signs in or up in the browser with a device code, and on a new account asks for
  the first site's name and host and prints its site key. The token is kept in the system keychain
  (macOS, and Linux with `secret-tool`) or in a file only the user can read, and is never printed.
- `stephook link [site key] [--yes]` writes the site key into `stephook.config.ts`, after asking.
- `stephook pull [--drafts]` writes the site's live content, or its draft, to
  `.stephook/bundle.json` and adds `.stephook/` to `.gitignore`.
- `stephook whoami` and `stephook logout`.
- `STEPHOOK_TOKEN` (a site token) wins over a saved sign-in, for CI.
