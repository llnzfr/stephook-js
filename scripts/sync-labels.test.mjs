import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseLabels } from './sync-labels.mjs';

describe('parseLabels', () => {
  it('reads every label in labels.yml with a colour and a description', () => {
    const labels = parseLabels(readFileSync('.github/labels.yml', 'utf8'));
    expect(labels.map((l) => l.name)).toEqual(['good first issue', 'help wanted', 'needs repro']);
    for (const l of labels) {
      expect(l.color).toMatch(/^[0-9a-f]{6}$/);
      expect(l.description).toBeTruthy();
    }
  });
});
