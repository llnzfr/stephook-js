/**
 * The SDK release the script tag pins, with its Subresource Integrity hash. The same as the
 * script-tag quickstart in apps/docs: a test fails when the two differ. Raise both with a release.
 */
export const sdkRelease = {
  version: '0.5.0',
  integrity: 'sha384-MpEa0ifuco4F46aCR01aln7ZNo97BwjqkPy2qBdF/lAbfGkWZKo94IVNQ8tc3/gB',
} as const;
