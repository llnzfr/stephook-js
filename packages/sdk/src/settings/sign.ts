/**
 * Signs settings files for tests, the CLI and sites that host their own. Not for pages. Needs a
 * runtime with native ML-DSA, such as Node 24.7 or later.
 */
import {
  signatureAlgorithms,
  type SignatureAlgorithm,
  type SignedSettings,
} from '@stephook/protocol';
import { toBase64Url } from './base64url';
import type { SettingsPublicKey } from './keys';

export type { SettingsPublicKey } from './keys';

export interface SettingsSigningKey {
  alg: SignatureAlgorithm;
  kid: string;
  privateKey: CryptoKey;
}

const ECDSA = { name: 'ECDSA', namedCurve: 'P-256', hash: 'SHA-256' };
const algorithm = (alg: SignatureAlgorithm) => (alg === 'ES256' ? ECDSA : { name: alg });

/** Makes one key for each algorithm. `publicKeys` goes to the SDK; keep `signingKeys` secret. */
export async function createSettingsKeys(
  kid: string,
): Promise<{ publicKeys: SettingsPublicKey[]; signingKeys: SettingsSigningKey[] }> {
  const publicKeys: SettingsPublicKey[] = [];
  const signingKeys: SettingsSigningKey[] = [];
  for (const alg of signatureAlgorithms) {
    const pair = (await crypto.subtle.generateKey(algorithm(alg), true, [
      'sign',
      'verify',
    ])) as CryptoKeyPair;
    // TypeScript's DOM library doesn't know `raw-public` yet.
    const format = (alg === 'ES256' ? 'raw' : 'raw-public') as 'raw';
    const raw = await crypto.subtle.exportKey(format, pair.publicKey);
    publicKeys.push({ alg, kid, key: toBase64Url(new Uint8Array(raw)) });
    signingKeys.push({ alg, kid, privateKey: pair.privateKey });
  }
  return { publicKeys, signingKeys };
}

/** Signs the exact text of a settings file. Check it with `validateSettings` first. */
export async function signSettings(
  text: string,
  keys: readonly SettingsSigningKey[],
): Promise<SignedSettings> {
  const complete =
    keys.length === signatureAlgorithms.length &&
    signatureAlgorithms.every((alg) => keys.some((key) => key.alg === alg));
  if (!complete) {
    throw new Error(`Sign with one key for each of ${signatureAlgorithms.join(' and ')}.`);
  }
  const bytes = new TextEncoder().encode(text);
  const signatures = await Promise.all(
    keys.map(async ({ alg, kid, privateKey }) => ({
      alg,
      kid,
      sig: toBase64Url(new Uint8Array(await crypto.subtle.sign(algorithm(alg), privateKey, bytes))),
    })),
  );
  return { payload: toBase64Url(bytes), signatures };
}
