import { Buffer } from 'node:buffer';
import { describe, expect, it } from 'vitest';
import { pins, sri } from './check-sri.mjs';

const TAG = `<script
  src="https://cdn.jsdelivr.net/npm/@stephook/sdk@0.3.0/dist/browser.global.js"
  integrity="sha384-abc"
  crossorigin="anonymous"
></script>`;

describe('pins', () => {
  it('reads the version and hash of a script tag', () => {
    expect(pins(TAG)).toEqual([{ version: '0.3.0', integrity: 'sha384-abc' }]);
  });

  it('skips a placeholder version', () => {
    expect(pins(TAG.replace('0.3.0', 'VERSION'))).toEqual([]);
  });
});

describe('sri', () => {
  it('hashes bytes as sha384 in base64', () => {
    expect(sri(Buffer.from('a'))).toMatch(/^sha384-[A-Za-z0-9+/]{64}$/);
  });
});
