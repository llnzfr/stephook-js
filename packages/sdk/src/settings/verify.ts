/** Loaded only when a signed file arrives, so it and its keys stay out of the core. */
import type { SignedSettings } from '@stephook/protocol';
import { fromBase64Url } from './base64url';
import { stephookKeys, type SettingsPublicKey } from './keys';

type Bytes = Uint8Array<ArrayBuffer>;

/** Checks one algorithm's signature over the exact bytes of a file. */
export type SettingsVerifier = (key: Bytes, signature: Bytes, message: Bytes) => Promise<boolean>;

/**
 * The algorithms this release can check, by the name a signature gives in `alg`. To add one, add
 * its verifier here and its keys to `stephookKeys`: from then on, files need its signature too.
 */
export const settingsVerifiers: Readonly<Record<string, SettingsVerifier>> = {
  ES256: async (key, signature, message) => {
    const curve = { name: 'ECDSA', namedCurve: 'P-256' };
    const publicKey = await crypto.subtle.importKey('raw', key, curve, false, ['verify']);
    return crypto.subtle.verify({ ...curve, hash: 'SHA-256' }, publicKey, signature, message);
  },
};

export type Verified =
  { payload: string } | { rejected: 'bad_shape' | 'missing_alg' | 'unknown_key' | 'bad_signature' };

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
 * Returns the signed text if, for every algorithm among `keys`, the file has a signature by one of
 * them and it verifies. The keys decide what is required, never the file, so removing a signature
 * can't weaken the check. A signature of any other algorithm is ignored: files can gain one before
 * every page knows it. Throws if this browser can't check a signature.
 */
export async function verifySettings(
  file: unknown,
  keys: readonly SettingsPublicKey[] = stephookKeys,
  verifiers = settingsVerifiers,
): Promise<Verified> {
  if (!isSigned(file)) return { rejected: 'bad_shape' };
  if (keys.length === 0) return { rejected: 'unknown_key' };

  let message: Bytes;
  try {
    message = fromBase64Url(file.payload);
  } catch {
    return { rejected: 'bad_shape' };
  }
  for (const alg of new Set(keys.map((key) => key.alg))) {
    const verify = Object.hasOwn(verifiers, alg) ? verifiers[alg] : undefined;
    if (!verify) throw new Error(`This version of the SDK can't check ${alg} signatures.`);

    const signatures = file.signatures.filter((each) => each.alg === alg);
    if (signatures.length === 0) return { rejected: 'missing_alg' };
    const findKey = (kid: string) => keys.find((key) => key.alg === alg && key.kid === kid);
    const signature = signatures.find(({ kid }) => findKey(kid));
    if (!signature) return { rejected: 'unknown_key' };

    let bytes: Bytes;
    try {
      bytes = fromBase64Url(signature.sig);
    } catch {
      return { rejected: 'bad_shape' };
    }
    const key = fromBase64Url(findKey(signature.kid)!.key);
    if (!(await verify(key, bytes, message))) return { rejected: 'bad_signature' };
  }
  return { payload: new TextDecoder().decode(message) };
}
