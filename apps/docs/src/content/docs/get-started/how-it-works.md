---
title: How StepHook works
description: 'The three parts of StepHook: markers in your code, journeys written by your product team, and the SDK that runs them.'
draft: true
sidebar:
  order: 1
---

StepHook lets your product team decide what an agent can do on your site, without a release. It
splits the work in three.

1. **You add markers.** A [marker](/sdk/markers/) is a `data-stephook-key` attribute on an element
   of your page, like a feature flag's call in your code. It is the only thing your team owns in
   your code, apart from the SDK install.
2. **Your product team writes journeys.** A journey is data: the steps a person takes on the page
   (fill, choose, click, confirm and a few more), built on your markers in StepHook. No journey is
   written in your repository.
3. **The SDK runs them.** It loads your site's journeys, watches the page, and opens a journey when
   a link or an agent asks for it. It acts on your real page, so a person sees what the agent does.

A journey has one user. It never says whether a person or an agent walks it, and it always stops at a
`confirm` for the user to press your own button.

## Ways in

- **A [link](/sdk/links/)** works with any agent today. The agent writes a link to your page with the
  journey's values after the `#`, and the user opens it.
- **WebMCP** is optional. The SDK can offer a journey to agents as a WebMCP tool, if the product
  team turns that on.

Next, [install the SDK](/get-started/install/) and [add your first markers](/get-started/first-journey/).

## Names

A journey is the task. A catalog lists the public ids of the items a task can pick from. A brief is a
page of plain Markdown that tells an agent what the site's journeys do. In MCP terms, a journey is a
tool, a catalog is a resource, and a brief works like a prompt that agents read by address.
