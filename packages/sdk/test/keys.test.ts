import { describe, expect, it } from 'vitest';
import { stephookFlagKeys, stephookKeys } from '../src/bundle/keys';

const bytes = (text: string) => Uint8Array.from(Buffer.from(text, 'base64url'));
const base64url = (data: Uint8Array) => Buffer.from(data).toString('base64url');

/** The name a key must carry: the RFC 7638 thumbprint of its public point. */
async function thumbprint(key: Uint8Array) {
  const jwk = `{"crv":"P-256","kty":"EC","x":"${base64url(key.subarray(1, 33))}","y":"${base64url(key.subarray(33))}"}`;
  return base64url(
    new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(jwk))),
  );
}

describe("StepHook's own keys", () => {
  it('holds two keys for bundles and one for the flag, and none in both lists', () => {
    expect(stephookKeys.map((key) => key.alg)).toEqual(['ES256', 'ES256']);
    expect(stephookFlagKeys.map((key) => key.alg)).toEqual(['ES256']);
    const kids = [...stephookKeys, ...stephookFlagKeys].map((key) => key.kid);
    expect(new Set(kids).size).toBe(3);
  });

  it.each([...stephookKeys, ...stephookFlagKeys])(
    'names $kid by its own bytes, a point a browser accepts',
    async ({ kid, key }) => {
      const raw = bytes(key);
      expect(raw).toHaveLength(65);
      expect(base64url(raw)).toBe(key);
      expect(await thumbprint(raw)).toBe(kid);
      // A mistyped key is not a point on the curve, and the import refuses it.
      const params = { name: 'ECDSA', namedCurve: 'P-256' };
      await expect(
        crypto.subtle.importKey('raw', raw, params, false, ['verify']),
      ).resolves.toBeDefined();
    },
  );
});
