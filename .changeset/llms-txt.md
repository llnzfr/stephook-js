---
'stephook': minor
---

Keep your site's `llms.txt` in step with your briefs.

- `stephook brief --llms` prints one line per brief the site serves: its title, its address on your
  site and its summary, ready to add to `llms.txt` by hand.
- The MCP server has a read-only `llms_txt` tool. Ask your coding agent to "update my llms.txt for
  StepHook": it gets the lines and how each `llms.txt` in the project differs from them, and is told
  to change only those lines.
- `stephook check` warns when `llms.txt` is missing a brief, has an out-of-date line or links to a
  brief the site no longer serves (`llms-missing`, `llms-outdated`, `llms-gone`), and fails when a
  journey link in it carries a password, card number or one-time code (`llms-secret-argument`).
