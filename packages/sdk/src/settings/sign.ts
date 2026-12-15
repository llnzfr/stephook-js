/** Signs settings files for tests, the CLI and sites that host their own. Not for pages. */
import type { SignedSettings } from '@stephook/protocol';
import { toBase64Url } from './base64url';
import type { SettingsPublicKey } from './keys';

export type { SettingsPublicKey } from './keys';

export interface SettingsSigningKey {
  alg: string;
  kid: string;
  privateKey: CryptoKey;
}

const ES256 = { name: 'ECDSA', namedCurve: 'P-256', hash: 'SHA-256' };

/** Makes a key for each algorithm in use. `publicKeys` goes to the SDK; keep `signingKeys` secret. */
export async function createSettingsKeys(
  kid: string,
): Promise<{ publicKeys: SettingsPublicKey[]; signingKeys: SettingsSigningKey[] }> {
  const { publicKey, privateKey } = await crypto.subtle.generateKey(ES256, true, [
    'sign',
    'verify',
  ]);
  const raw = new Uint8Array(await crypto.subtle.exportKey('raw', publicKey));
  return {
    publicKeys: [{ alg: 'ES256', kid, key: toBase64Url(raw) }],
    signingKeys: [{ alg: 'ES256', kid, privateKey }],
  };
}

/** Signs the exact text of a settings file. Check it with `validateSettings` first. */
export async function signSettings(
  text: string,
  keys: readonly SettingsSigningKey[],
): Promise<SignedSettings> {
  if (keys.length === 0) throw new Error('Give at least one key to sign with.');
  const bytes = new TextEncoder().encode(text);
  const signatures = await Promise.all(
    keys.map(async ({ alg, kid, privateKey }) => {
      if (alg !== 'ES256') throw new Error(`Can't sign with ${alg}. Use ES256.`);
      const sig = await crypto.subtle.sign(ES256, privateKey, bytes);
      return { alg, kid, sig: toBase64Url(new Uint8Array(sig)) };
    }),
  );
  return { payload: toBase64Url(bytes), signatures };
}
