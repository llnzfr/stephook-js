# @stephook/protocol

The StepHook journey format. A journey describes one task on a site as plain typed data: the
steps, the `data-agent` markers they use, and what "done" means.

Pre-release: the format is `v0` and will change.

```ts
import { defineJourney } from '@stephook/protocol';

export default defineJourney({
  id: 'get-quote',
  intent: 'check.quote',
  description: 'Get a car insurance quote',
  goal: {
    start: { marker: 'quote-form' },
    done: { response: { url: '/api/quotes', method: 'POST', status: 201 } },
  },
  steps: [
    { fill: 'zip-code', schema: { type: 'string', pattern: '^\\d{5}$' } },
    { click: 'continue' },
    { confirm: 'share-details', text: 'Share your details?' },
  ],
});
```

## Steps

| Step       | What it does                                                   |
| ---------- | -------------------------------------------------------------- |
| `fill`     | Type a value into the marked field. Needs a `schema`.          |
| `choose`   | Pick from a list, select or radio group. Needs a `schema`.     |
| `click`    | Click the marked element.                                      |
| `waitFor`  | Wait until the marked element is visible.                      |
| `confirm`  | Ask the person to approve. Needs `text`.                       |
| `takeOver` | Hand control to the person. Ends the run. Needs `text`.        |
| `branch`   | Run the steps of the first `when` marker to appear.            |
| `run`      | Call a handler the app registers. Only WebMCP agents run this. |

Every step can have an `id` and a `timeout` in milliseconds. The id defaults to the marker, key or
handler name, and to `branch-<first marker>` for a branch. It must be unique in the journey.

## Entry points

- `@stephook/protocol`: the types, `defineJourney`, `toJourneyData`, `collectArgs`, `listKeys` and
  the intent list. No dependencies are loaded.
- `@stephook/protocol/validate`: `validateJourney` and the Zod schemas, for tools and tests.
- `@stephook/protocol/journey.v0.json`: the JSON Schema (2020-12).

```ts
import { validateJourney } from '@stephook/protocol/validate';

const result = validateJourney(json);
if (!result.ok) for (const { path, message } of result.errors) console.error(path, message);
```
