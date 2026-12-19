---
title: Journey format
description: Every field of a journey, generated from the published JSON Schema.
sidebar:
  order: 1
---

This page is generated from `https://stephook.com/schemas/journey/v0.json`. The format is `v0` and will change.

| Field               | Type                    | Required | Description                                                                                   |
| ------------------- | ----------------------- | -------- | --------------------------------------------------------------------------------------------- |
| `$schema`           | string                  |          |                                                                                               |
| `id`                | string                  | yes      | Never changes once published.                                                                 |
| `intent`            | [intent](#intent)       | yes      |                                                                                               |
| `description`       | [keyedText](#keyedtext) | yes      |                                                                                               |
| `title`             | [keyedText](#keyedtext) |          |                                                                                               |
| `toolName`          | string                  |          | The name agents call the journey's tool by. Defaults to the id with _ for -.                  |
| `expose`            | array of `"webmcp"`     |          | The drivers that offer the journey to agents. Defaults to ["webmcp"]; [] means observed only. |
| `goal`              | object                  | yes      |                                                                                               |
| `goal.start`        | object                  | yes      |                                                                                               |
| `goal.start.marker` | string                  | yes      | The value of a data-agent attribute.                                                          |
| `goal.done`         | object or object        | yes      |                                                                                               |
| `steps`             | array of [step](#step)  | yes      |                                                                                               |

## intent

Type: one of 76 values

## keyedText

Type: string

## step

### `fill`

| Field                | Type    | Required | Description                 |
| -------------------- | ------- | -------- | --------------------------- |
| `fill`               | string  | yes      | Type into the marked field. |
| `schema`             | object  | yes      |                             |
| `schema.title`       | string  |          |                             |
| `schema.description` | string  |          |                             |
| `optional`           | boolean |          |                             |
| `id`                 | string  |          | Names the step.             |
| `timeout`            | integer |          |                             |

### `choose`

| Field                | Type    | Required | Description                |
| -------------------- | ------- | -------- | -------------------------- |
| `choose`             | string  | yes      | Pick from the marked list. |
| `schema`             | object  | yes      |                            |
| `schema.title`       | string  |          |                            |
| `schema.description` | string  |          |                            |
| `optional`           | boolean |          |                            |
| `id`                 | string  |          | Names the step.            |
| `timeout`            | integer |          |                            |

### `click`

| Field     | Type    | Required | Description               |
| --------- | ------- | -------- | ------------------------- |
| `click`   | string  | yes      | Click the marked element. |
| `id`      | string  |          | Names the step.           |
| `timeout` | integer |          |                           |

### `waitFor`

| Field     | Type    | Required | Description                  |
| --------- | ------- | -------- | ---------------------------- |
| `waitFor` | string  | yes      | Wait for the marked element. |
| `id`      | string  |          | Names the step.              |
| `timeout` | integer |          |                              |

### `confirm`

| Field      | Type                                      | Required | Description                                                     |
| ---------- | ----------------------------------------- | -------- | --------------------------------------------------------------- |
| `confirm`  | string                                    | yes      | The person approves on the site's own control with this marker. |
| `text`     | [keyedText](#keyedtext)                   | yes      |                                                                 |
| `required` | boolean                                   |          |                                                                 |
| `level`    | `"ask"` or `"passkey"` or `"out-of-band"` |          | How the site's control confirms. Defaults to ask.               |
| `id`       | string                                    |          | Names the step.                                                 |
| `timeout`  | integer                                   |          |                                                                 |

### `takeOver`

| Field      | Type                    | Required | Description                                            |
| ---------- | ----------------------- | -------- | ------------------------------------------------------ |
| `takeOver` | string                  | yes      | Hand control to the person. The last step of its list. |
| `text`     | [keyedText](#keyedtext) | yes      |                                                        |
| `id`       | string                  |          | Names the step.                                        |
| `timeout`  | integer                 |          |                                                        |

### `branch`

| Field     | Type            | Required | Description                                  |
| --------- | --------------- | -------- | -------------------------------------------- |
| `branch`  | array of object | yes      | Run the steps of the first marker to appear. |
| `id`      | string          |          | Names the step.                              |
| `timeout` | integer         |          |                                              |

### `read`

| Field                | Type    | Required | Description                                             |
| -------------------- | ------- | -------- | ------------------------------------------------------- |
| `read`               | string  | yes      | Return the marked visible element's value to the agent. |
| `schema`             | object  |          |                                                         |
| `schema.title`       | string  |          |                                                         |
| `schema.description` | string  |          |                                                         |
| `optional`           | boolean |          |                                                         |
| `id`                 | string  |          | Names the step.                                         |
| `timeout`            | integer |          |                                                         |
