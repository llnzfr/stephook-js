---
title: List your briefs in llms.txt
description: Add a line for each brief to your site's llms.txt, with your coding agent or by hand, and keep the file in step.
sidebar:
  order: 7
---

Many sites keep an `llms.txt` at their root: a short Markdown file that tells agents what the site
is and where to read more. If yours has one, it's the first place an agent looks, so it should
point to your briefs. Each brief already holds the detail: what each task needs and how to write its
link. `llms.txt` only needs one line per brief:

```md
## Tasks

- [Visit the shop](https://shop.example/steps/visit): How to book a visit to the shop.
```

Each line has the brief's title, its address on your site, and its summary, all taken from the
brief you wrote in the dashboard. StepHook adds to your file and never replaces it. The rest of the
file stays in your words.

## With your coding agent

Add the [MCP server](/cli/mcp/) to your coding agent, pull your journeys (`npx stephook pull`, or
`pull --drafts` to try drafts), then ask:

> Update my llms.txt for StepHook.

The server's `llms_txt` tool gives the agent the lines, and tells it how each `llms.txt` in your
project differs from them: which lines are missing, which no longer match their brief, and which
point to a brief your site no longer serves. The agent proposes an edit for you to review. It's
told to change only those lines and to keep every other line as it is, in its words, order and
style. The tool reads only: it writes no file and makes no network request.

When you rename a brief or change its summary in the dashboard, pull again and ask again. The
agent changes only that brief's line.

## By hand

Print the lines with the CLI:

```sh
npx stephook brief --llms
```

It prints one line for each brief your site serves, in the order of your briefs. Put them under a
heading of their own, such as `## Tasks`, or in a section you already have. A brief is left out
when every journey it names is stopped or switched off, because your site serves no brief then.
The CLI says which ones it left out.

The links go to your site's first allowed host and to the path where your site serves briefs, which
is `/steps` unless `briefPrefix` in `stephook.config.ts` says otherwise. Pass `--host` to use
another host.

## Keep it in step

[`stephook check`](/cli/check/) compares each `llms.txt` in your repository with your briefs, as
warnings you can act on:

- `llms-missing`: your site serves a brief that the file doesn't link to.
- `llms-outdated`: a line links to a brief, but its title or summary has changed.
- `llms-gone`: a line links to a brief your site no longer serves.

A line counts as StepHook's when it links to an address under your brief path on one of your
allowed hosts. The check never reports any other line. When your project has no `llms.txt`, it
reports nothing.

## Never put secrets in a link

Passwords, card numbers and one-time codes are never part of a link to a journey. The user types
them on the page. Briefs never list those fields, and `stephook check` fails with
`llms-secret-argument` when a journey link written into `llms.txt` carries one, even one written by
hand.
