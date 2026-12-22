export interface BundlePublicKey {
  /** `ES256` or `ML-DSA-65`. A bundle needs a signature for every algorithm in a list of keys. */
  alg: string;
  kid: string;
  /** The raw public key in base64url. ES256: the 65-byte uncompressed point. ML-DSA-65: 1,952 bytes. */
  key: string;
}

/**
 * StepHook's own keys, the current and the next one, so that a release already knows the next key
 * when signing moves to it. A bundle signed by any other key is rejected as `unknown_key`, and the
 * page runs only what its own code registers.
 *
 * These are the ES256 keys. StepHook signs every bundle with ML-DSA-65 as well, and a signature of
 * an algorithm with no key here is ignored, so those keys can join this list in a later release
 * without a change to what is served. Each is 1,952 bytes that don't compress, which the script
 * tag has no room for today.
 */
export const stephookKeys: readonly BundlePublicKey[] = [
  {
    alg: 'ES256',
    kid: 'VZjyBz_Cb2rO3ArVRSgayNv1cfLFsGz-DL-faX35-HU',
    key: 'BGl8F4oVaeoOCKrdOpP9NhUllCC5Tmbx8UsloPoZ_EZ7vX_jLN-JcsQWx8wHsQoyBmR7acqsljz175E0xf10H8c',
  },
  {
    alg: 'ES256',
    kid: 'VynXoacK4TdNkQWFWEtDkjGHh99RVGIF29vLL878IT0',
    key: 'BAzVs1FzwjItWL1Rl7DaEgZM7ItVcNQHRvJFZtKkOUC_VgtsPPRi0qNIjXydopSAilvktSKeJauzVtIfLzZJm2M',
  },
];

/**
 * The keys that sign StepHook's global flag. They are not the bundles' keys: whoever may switch the
 * flag can sign no bundle with them, and a bundle can't pass as a flag. A flag file they did not sign is
 * unreadable, and a page carries on.
 */
export const stephookFlagKeys: readonly BundlePublicKey[] = [
  {
    alg: 'ES256',
    kid: 'NDL4b_EGDR6x1pq7nkCGmB5Avz_ydmoSP01FtWgQzdI',
    key: 'BP1566mdfa2W9fGYsQ1Nd1V_6t0zvuZ8FNoouzLM59rEq9bdDm0pAKlgWW25nVBIA1JP2tYvvJ_sYNM40dEavfI',
  },
];
