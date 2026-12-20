# Examples

Three small apps that show the same journey, "book a visit", with each way to load the SDK. Each is
tested in CI on Chromium, Firefox and WebKit, with no model key and no network call to StepHook.

| Example      | How it loads the SDK                                          |
| ------------ | ------------------------------------------------------------- |
| [html](html) | The script tag from jsDelivr, with a Subresource hash         |
| [vite](vite) | `@stephook/sdk/browser` from npm, in a Vite app               |
| [next](next) | `@stephook/sdk/browser` from npm, in a Next.js App Router app |

Every app holds only the `data-stephook-key` markers on its elements, which developers own. No
example holds a journey: journeys are written in the StepHook dashboard and served in the site
bundle. The journey in each `fixtures/` folder is test data, loaded by the tests alone with
`provideJourneys` from `@stephook/sdk/testing`.
