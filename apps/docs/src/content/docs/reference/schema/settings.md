---
title: Settings format
description: Every field of the settings file, generated from the published JSON Schema.
sidebar:
  order: 2
---

This page is generated from `https://stephook.com/schemas/settings/v0.json`. The format is `v0` and will change.

| Field         | Type             | Required | Description                      |
| ------------- | ---------------- | -------- | -------------------------------- |
| `$schema`     | string           |          |                                  |
| `site`        | string           | yes      | The site's key.                  |
| `environment` | string           | yes      |                                  |
| `version`     | integer          | yes      | Only goes up.                    |
| `publishedAt` | string           | yes      |                                  |
| `paused`      | boolean          |          | Stops every journey on the site. |
| `journeys`    | object of object | yes      | By journey id.                   |

## keyedText

Type: string
