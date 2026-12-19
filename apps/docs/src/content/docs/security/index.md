---
title: Security
description: What StepHook can and cannot do on your site.
sidebar:
  label: Overview
  order: 0
---

This section is written for the person who reviews StepHook for your company. It is a draft. Each
page says what is built today and marks what is planned.

- **Security model.** What StepHook serves, what it never does to your page, and where the trust
  boundaries are.
- **Settings signing.** How the SDK checks the file that changes what agents see.
- **Content Security Policy.** The one host to allow, and when the SDK makes no request at all.
- **Data collected.** What a journey event holds, and what never leaves the page.
- **Kill switches.** How to stop one journey, or all of them, and what happens when settings can't be
  fetched.

Internal runbooks and operating details aren't published. To ask a question this section doesn't
answer, or to report a vulnerability, follow the policy in
[SECURITY.md](https://github.com/stephook/stephook-js/blob/main/SECURITY.md).
