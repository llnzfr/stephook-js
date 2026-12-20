# stephook

## 0.1.0

### Minor Changes

- [#67](https://github.com/stephook/stephook-js/pull/67) [`adce020`](https://github.com/stephook/stephook-js/commit/adce0202df9ee01acf6936a115bb2c48a233267a) Thanks [@spandrelsys](https://github.com/spandrelsys)! - `stephook check [--file <path>] [--format text|json|sarif|prompt]` checks the pulled file against
  the markers in the code, and fails when a live journey uses a `data-stephook-key` the code doesn't
  have. It also validates the file, and warns about markers only drafts use, markers nothing uses,
  `data-stephook-value` on form fields or holding what looks like personal data, and links: a journey
  offered by link that fills a secret field fails, and a click before the first confirm or hash
  routing with fragment links warns. Each check's level can be set under `checks` in
  `stephook.config.ts`. It makes no network request and writes no file.

  The marker search now also finds keys a script sets with `dataset.stephookKey = '…'` or
  `setAttribute('data-stephook-key', '…')`.

- [#67](https://github.com/stephook/stephook-js/pull/67) [`0ba93ca`](https://github.com/stephook/stephook-js/commit/0ba93cae78e737a31b46aaffe857d215a6d0bfb6) Thanks [@spandrelsys](https://github.com/spandrelsys)! - `stephook dev [--file <path>] [--port <number>]` serves the pulled file at
  `http://localhost:4319/bundle.json` for the SDK's `bundleUrl`, so a draft can be tried on a page on
  this machine before it is published. It listens on `127.0.0.1` only, lets only pages on this machine
  read the file, and reads the file again on each request.

- [#67](https://github.com/stephook/stephook-js/pull/67) [`547730b`](https://github.com/stephook/stephook-js/commit/547730b636602bd17f22297382aad13072f7c844) Thanks [@spandrelsys](https://github.com/spandrelsys)! - `stephook init` installs `@stephook/sdk` with the project's package manager, writes
  `stephook.config.ts` if there is none, and prints how to start the SDK for the framework it finds (or
  the script tag where there is no `package.json`). `stephook doctor` prints what is set up (Node, the
  SDK, the config and site key, sign-in, the pulled file, Playwright) with no network request and no
  token in its output.

- [#66](https://github.com/stephook/stephook-js/pull/66) [`ad1160b`](https://github.com/stephook/stephook-js/commit/ad1160b269ff6945d403d2f9e274079b9a8a9e95) Thanks [@spandrelsys](https://github.com/spandrelsys)! - `stephook register [--dry-run]` reports the repository's `data-stephook-key` markers to the linked
  site, so they appear on the dashboard's Elements page. A plain text search finds literal keys in any
  framework or template, respects `.gitignore` and skips dependencies and build output. It sends each
  key, whether it marks rows (an element with it also has `data-stephook-value`), and up to 20
  relative file paths: no file contents, marker values, absolute paths or repository address.
  `--dry-run` prints the keys and makes no request.

- [#64](https://github.com/stephook/stephook-js/pull/64) [`fcb6b8a`](https://github.com/stephook/stephook-js/commit/fcb6b8a351d275a1360dd5c2af5cd3728be3c002) Thanks [@spandrelsys](https://github.com/spandrelsys)! - The first release of the CLI, the unscoped `stephook` package.

  - `stephook login` signs in or up in the browser with a device code, and on a new account asks for
    the first site's name and host and prints its site key. The token is kept in the system keychain
    (macOS, and Linux with `secret-tool`) or in a file only the user can read, and is never printed.
  - `stephook link [site key] [--yes]` writes the site key into `stephook.config.ts`, after asking.
  - `stephook pull [--drafts]` writes the site's live content, or its draft, to
    `.stephook/bundle.json` and adds `.stephook/` to `.gitignore`.
  - `stephook whoami` and `stephook logout`.
  - `STEPHOOK_TOKEN` (a site token) wins over a saved sign-in, for CI.
