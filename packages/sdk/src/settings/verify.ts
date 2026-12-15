/** Loaded only when a signed file arrives, so it and its keys stay out of the core. */
import {
  signatureAlgorithms,
  type SignatureAlgorithm,
  type SignedSettings,
} from '@stephook/protocol';
import { fromBase64Url } from './base64url';
import { stephookKeys, type SettingsPublicKey } from './keys';

type Bytes = Uint8Array<ArrayBuffer>;
type Verifier = (key: Bytes, signature: Bytes, message: Bytes) => Promise<boolean>;

/** The scheme changes here, not in the format: a file names its algorithms. */
const verifiers: Record<SignatureAlgorithm, Verifier> = {
  ES256: async (key, signature, message) => {
    const curve = { name: 'ECDSA', namedCurve: 'P-256' };
    const publicKey = await crypto.subtle.importKey('raw', key, curve, false, ['verify']);
    return crypto.subtle.verify({ ...curve, hash: 'SHA-256' }, publicKey, signature, message);
  },
  'ML-DSA-65': async (key, signature, message) => {
    // The fallback throws on another length, where WebCrypto says no.
    if (signature.length !== 3309) return false;
    let publicKey: CryptoKey;
    try {
      // TypeScript's DOM library doesn't know this key format yet.
      const format = 'raw-public' as 'raw';
      publicKey = await crypto.subtle.importKey(format, key, 'ML-DSA-65', false, ['verify']);
    } catch {
      const { ml_dsa65 } = await import('./ml-dsa');
      return ml_dsa65.verify(signature, message, key);
    }
    return crypto.subtle.verify('ML-DSA-65', publicKey, signature, message);
  },
};

export type Verified =
  { payload: string } | { rejected: 'bad_shape' | 'unknown_alg' | 'unknown_key' | 'bad_signature' };

function isSigned(value: unknown): value is SignedSettings {
  const file = value as SignedSettings | null | undefined;
  return (
    typeof file?.payload === 'string' &&
    Array.isArray(file.signatures) &&
    file.signatures.every(
      (each) =>
        typeof each?.alg === 'string' &&
        typeof each.kid === 'string' &&
        typeof each.sig === 'string',
    )
  );
}

/**
 * Returns the signed text if the file has exactly one signature of every algorithm, each by a key
 * we know, and all of them verify. Throws if this browser can't check it.
 */
export async function verifySettings(
  file: unknown,
  keys: readonly SettingsPublicKey[] = stephookKeys,
): Promise<Verified> {
  if (!isSigned(file)) return { rejected: 'bad_shape' };
  const { payload, signatures } = file;

  if (signatures.some(({ alg }) => !Object.hasOwn(verifiers, alg))) {
    return { rejected: 'unknown_alg' };
  }
  const complete =
    signatures.length === signatureAlgorithms.length &&
    signatureAlgorithms.every((alg) => signatures.some((each) => each.alg === alg));
  if (!complete) return { rejected: 'bad_signature' };

  const checks: { verify: Verifier; key: SettingsPublicKey; sig: Bytes }[] = [];
  let message: Bytes;
  try {
    message = fromBase64Url(payload);
    for (const { alg, kid, sig } of signatures) {
      const key = keys.find((each) => each.alg === alg && each.kid === kid);
      if (!key) return { rejected: 'unknown_key' };
      checks.push({ verify: verifiers[key.alg], key, sig: fromBase64Url(sig) });
    }
  } catch {
    return { rejected: 'bad_shape' };
  }
  for (const { verify, key, sig } of checks) {
    if (!(await verify(fromBase64Url(key.key), sig, message))) return { rejected: 'bad_signature' };
  }
  return { payload: new TextDecoder().decode(message) };
}
