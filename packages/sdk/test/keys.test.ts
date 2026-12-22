import { describe, expect, it } from 'vitest';
import { stephookFlagKeys, stephookKeys } from '../src/bundle/keys';

const bytes = (text: string) => Uint8Array.from(Buffer.from(text, 'base64url'));
const base64url = (data: Uint8Array) => Buffer.from(data).toString('base64url');
const sha256 = async (text: string) =>
  base64url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))));

/** The name a key must carry: a thumbprint of its public bytes, written as a JSON Web Key. */
const thumbprint = (alg: string, key: Uint8Array) =>
  sha256(
    alg === 'ES256'
      ? `{"crv":"P-256","kty":"EC","x":"${base64url(key.subarray(1, 33))}","y":"${base64url(key.subarray(33))}"}`
      : `{"alg":"ML-DSA-65","kty":"AKP","pub":"${base64url(key)}"}`,
  );

describe("StepHook's own keys", () => {
  it('holds two keys of each algorithm for bundles and one of each for the flag', () => {
    expect(stephookKeys.map((key) => key.alg)).toEqual([
      'ES256',
      'ML-DSA-65',
      'ES256',
      'ML-DSA-65',
    ]);
    expect(stephookFlagKeys.map((key) => key.alg)).toEqual(['ES256', 'ML-DSA-65']);
    // No key is in both lists: a flag key must never check a bundle.
    const kids = [...stephookKeys, ...stephookFlagKeys].map((key) => key.kid);
    expect(new Set(kids).size).toBe(6);
  });

  it.each([...stephookKeys, ...stephookFlagKeys])(
    'names the $alg key $kid by its own bytes',
    async ({ alg, kid, key }) => {
      const raw = bytes(key);
      expect(raw).toHaveLength(alg === 'ES256' ? 65 : 1952);
      expect(base64url(raw)).toBe(key);
      expect(await thumbprint(alg, raw)).toBe(kid);
      if (alg === 'ES256') {
        // A mistyped key is not a point on the curve, and the import refuses it.
        const params = { name: 'ECDSA', namedCurve: 'P-256' };
        await expect(
          crypto.subtle.importKey('raw', raw, params, false, ['verify']),
        ).resolves.toBeDefined();
      }
    },
  );
});
