/** The error thrown when the server entry runs in a page. */
export const IN_PAGE_MESSAGE =
  '@stephook/sdk/server is for server code and was loaded in a page. ' +
  'Import the runtime from @stephook/sdk/browser instead.';

/** Throws if this runs in a browser page: the server entry must never be bundled into one. */
export function assertNotInPage(): void {
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    throw new Error(IN_PAGE_MESSAGE);
  }
}
