/**
 * The SDK release the script tag pins, with its Subresource Integrity hash. The same as the
 * script-tag quickstart in apps/docs: a test fails when the two differ. Raise both with a release.
 */
export const sdkRelease = {
  version: '0.5.1',
  integrity: 'sha384-3PIQKm6SD6S1UdAeLMddMFev+gpyrTZMKm1O35qGphY2Ouu13fKBzq1juXSVST6J',
} as const;
