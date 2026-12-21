# Brief agent check

Gives an existing headless agent the address of a brief and a fixed prompt, takes the link the agent
answers with, and checks it with `openJourneyLink` from `@stephook/sdk/testing`: the page fills, and
the run stops at the confirm without submitting.

It reuses the "book a visit" page from [html](../html). `server.ts` serves it with its brief at
`/steps/book`, written from `fixtures/` the way StepHook writes briefs.

```sh
pnpm --filter @stephook/protocol --filter @stephook/sdk build
pnpm --filter @stephook/example-brief-agent-check check                        # Claude Code, `claude -p`
AGENT_COMMAND='my-agent "$PROMPT"' pnpm --filter @stephook/example-brief-agent-check check
```

The agent needs your own model key, so the check is not part of `pnpm test` or CI. The
[brief-agent-check workflow](../../.github/workflows/brief-agent-check.yml) runs it by hand.
`CHROMIUM_PATH` points at a Chromium you already have. The recipe, with the other agents and the
runs recorded so far, is [Test a brief with a headless agent](../../apps/docs/src/content/docs/guides/test-a-brief.md).
