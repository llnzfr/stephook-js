// Reads sessions.jsonl and reports, for each signal and for two combined rules, how often it
// fires per label, with precision and recall for telling agents from people. A label that starts
// with `agent` or `automation` counts as an agent; every other label counts as a person.
import { readFileSync } from 'node:fs';

const input = new URL(process.argv[2] ?? './sessions.jsonl', import.meta.url);
const { tokens } = JSON.parse(
  readFileSync(new URL('./agent-tokens.json', import.meta.url), 'utf8'),
);
const sessions = readFileSync(input, 'utf8')
  .split('\n')
  .filter(Boolean)
  .map((line) => JSON.parse(line));

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted.length === 0 ? undefined : sorted[Math.floor(sorted.length / 2)];
};
const fields = (session) => Object.values(session.fields);

/** Each signal says "agent" for a session, or not. Strong ones are declared or exact. */
export const signals = {
  // Exact or declared.
  webmcp_call: { strong: true, fires: (s) => s.webmcpCalls > 0 },
  signed_web_bot_auth: { strong: true, fires: (s) => s.server.signed },
  agent_user_agent: {
    strong: true,
    fires: (s) => tokens.some((token) => s.server.userAgent.includes(token)),
  },
  // Automation flags.
  webdriver: { strong: true, fires: (s) => s.webdriver },
  automation_globals: { strong: true, fires: (s) => s.automationGlobals.length > 0 },
  headless_user_agent: { strong: true, fires: (s) => /Headless/.test(s.userAgent) },
  // Behaviour: weaker, and the ones to watch for keyboard and screen-reader users.
  untrusted_events: { strong: false, fires: (s) => s.events.untrusted > 0 },
  no_pointer_movement: {
    strong: false,
    fires: (s) => s.clicks.length > 0 && s.pointerMoves === 0,
  },
  instant_fill: {
    strong: false,
    // A text field that changed with no key pressed and nothing pasted: also browser autofill and
    // dictation. A select changes with no key when picked with a mouse, so it doesn't count.
    fires: (s) =>
      fields(s).some((f) => f.kind !== 'select' && f.inputs > 0 && f.keys === 0 && f.pastes === 0),
  },
  machine_typing: {
    strong: false,
    // People rarely hold under 20 ms between keys.
    fires: (s) => s.keyIntervals.length >= 3 && median(s.keyIntervals) < 20,
  },
};

const rules = {
  ...Object.fromEntries(Object.entries(signals).map(([name, { fires }]) => [name, fires])),
  'any strong signal': (s) => Object.values(signals).some((x) => x.strong && x.fires(s)),
  'strong, or two behaviour signals': (s) =>
    Object.values(signals).some((x) => x.strong && x.fires(s)) ||
    Object.values(signals).filter((x) => !x.strong && x.fires(s)).length >= 2,
};

const isAgent = (s) => /^(agent|automation)/.test(s.label);
const labels = [...new Set(sessions.map((s) => s.label))].sort();
const percent = (n, d) => (d === 0 ? 'n/a' : `${Math.round((100 * n) / d)}%`);

const header = [
  'Rule',
  'Precision',
  'Recall',
  ...labels.map((l) => `${l} (n=${sessions.filter((s) => s.label === l).length})`),
];
const rows = Object.entries(rules).map(([name, fires]) => {
  const flagged = sessions.filter(fires);
  const tp = flagged.filter(isAgent).length;
  const agents = sessions.filter(isAgent).length;
  return [
    name,
    percent(tp, flagged.length),
    percent(tp, agents),
    ...labels.map((label) => {
      const of = sessions.filter((s) => s.label === label);
      return percent(of.filter(fires).length, of.length);
    }),
  ];
});

const line = (cells) => `| ${cells.join(' | ')} |`;
console.log(line(header));
console.log(line(header.map(() => '---')));
for (const row of rows) console.log(line(row));
