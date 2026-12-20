import { CHECKS, type Finding } from './rules';

export const FORMATS = ['text', 'json', 'sarif', 'prompt'] as const;
export type Format = (typeof FORMATS)[number];

const where = (finding: Finding) =>
  finding.place ? `${finding.place.file}:${finding.place.line}` : (finding.path ?? '');

function count(findings: Finding[]) {
  const errors = findings.filter((f) => f.level === 'error').length;
  return { errors, warnings: findings.length - errors };
}

export function text(findings: Finding[], checked: string): string {
  const { errors, warnings } = count(findings);
  const lines = findings.map((finding) => {
    const at = where(finding);
    return `${finding.level === 'error' ? 'error' : 'warn '}  ${finding.message}${at ? `\n       ${at}` : ''}  (${finding.check})`;
  });
  const summary =
    findings.length === 0
      ? `No problems in ${checked}.`
      : `${errors} error${errors === 1 ? '' : 's'}, ${warnings} warning${warnings === 1 ? '' : 's'} in ${checked}.`;
  return [...lines, ...(lines.length ? [''] : []), summary].join('\n');
}

export function json(findings: Finding[]): string {
  return JSON.stringify({ findings, summary: count(findings) }, null, 2);
}

/** SARIF 2.1.0, which code scanning tools read. */
export function sarif(findings: Finding[], version: string): string {
  const ids = Object.keys(CHECKS) as (keyof typeof CHECKS)[];
  return JSON.stringify(
    {
      $schema: 'https://json.schemastore.org/sarif-2.1.0.json',
      version: '2.1.0',
      runs: [
        {
          tool: {
            driver: {
              name: 'stephook',
              version,
              informationUri: 'https://docs.stephook.com/cli/check/',
              rules: ids.map((id) => ({
                id,
                shortDescription: { text: CHECKS[id].summary },
                defaultConfiguration: { level: CHECKS[id].level === 'warn' ? 'warning' : 'error' },
              })),
            },
          },
          results: findings.map((finding) => ({
            ruleId: finding.check,
            ruleIndex: ids.indexOf(finding.check),
            level: finding.level === 'warn' ? 'warning' : 'error',
            message: { text: finding.fix ? `${finding.message} ${finding.fix}` : finding.message },
            ...(finding.place
              ? {
                  locations: [
                    {
                      physicalLocation: {
                        artifactLocation: { uri: finding.place.file },
                        region: { startLine: finding.place.line },
                      },
                    },
                  ],
                }
              : {}),
          })),
        },
      ],
    },
    null,
    2,
  );
}

/**
 * A request to paste into a coding agent. A fixed template filled with the findings: nothing here
 * is written by a model.
 */
export function prompt(findings: Finding[]): string {
  if (findings.length === 0) return 'StepHook check found nothing to fix.';
  const items = findings.map((finding, index) => {
    const parts = [`${index + 1}. ${finding.message}`];
    if (finding.place) parts.push(`   Where: ${finding.place.file}, line ${finding.place.line}.`);
    if (finding.fix) parts.push(`   Fix: ${finding.fix}`);
    return parts.join('\n');
  });
  return [
    'Fix these findings from `stephook check` in this repository.',
    '',
    'StepHook journeys are written in the StepHook dashboard, not in this repository. They find',
    'elements by their data-stephook-key attribute, so each key a journey uses must be on the right',
    'element, written out in full. Change only the markup the findings name. Do not add journey',
    'files, do not change visible text, and do not add hidden text.',
    '',
    ...items,
    '',
    'Then run `npx stephook check` again until it reports no errors.',
  ].join('\n');
}
