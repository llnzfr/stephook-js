---
title: Your first journey
description: Add markers and the SDK to a page, then open the journey by a link.
draft: true
sidebar:
  order: 3
---

This takes about ten minutes. You need a site you can edit and a site key. The free developer tier
gives you one: run `npx stephook login` (see [Sign in, link and pull](/cli/sign-in/)).

## 1. Mark the elements

Put `data-stephook-key` on the controls a task uses. Put it on the control itself, not on a wrapper:

```html
<input data-stephook-key="book-date" type="date" />
<button data-stephook-key="book-submit">Book</button>
```

A key is 1 to 64 lowercase letters, digits and hyphens. See [Markers](/sdk/markers/) for the
element each kind of step can use.

Then tell StepHook which keys your site has, so your product team can build journeys from them:

```sh
npx stephook register
```

See [Register your markers](/cli/register/).

## 2. Install the SDK

Follow [Install](/get-started/install/). With a site key, the SDK fetches your site's journeys
from StepHook. Without one it makes no network request, and journeys come only from local test data
(see [Work offline](/guides/offline/)).

## 3. Write the journey in StepHook

Your product team builds the journey on the markers you added: which element to fill, what to click,
and where the user must `confirm`. Nothing is added to your repository. The journey has an id, such
as `book-table`, and the page it starts on.

## 4. Open it by a link

Write the journey's id and its values after the `#`:

```text
https://shop.example/book#sh.journey=book-table&sh.date=2027-03-01
```

The SDK fills your real page as far as the first `confirm`, then stops. Only the user presses your
button. [Links to a journey](/sdk/links/) says what a link can and cannot do.

Then [check that it works](/get-started/verify/).
