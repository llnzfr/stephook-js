import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Page } from '@playwright/test';
import { LOCAL_BUNDLE } from '../bundle/client';

/** Where `stephook pull` leaves the site's bundle, from the project's folder. */
const PULLED = '.stephook/bundle.json';

export interface LocalBundleOptions {
  /** The pulled file. Defaults to `.stephook/bundle.json` in the folder the tests run from. */
  file?: string;
}

/**
 * The pulled file as the SDK reads a local bundle: a draft has release number 0 and no publish time,
 * so those are filled in. The content is served as it is.
 */
function asLocal(text: string): string {
  const bundle = JSON.parse(text) as Record<string, unknown>;
  delete bundle.draft;
  if (typeof bundle.version !== 'number' || bundle.version < 1) bundle.version = 1;
  if (typeof bundle.publishedAt !== 'string') bundle.publishedAt = new Date().toISOString();
  return JSON.stringify(bundle);
}

/**
 * Serves the pulled bundle to the page under test where `stephook dev` would, so that a page on
 * this machine runs it, drafts included, with no dev server and no change to the app. Call it before
 * the page loads. The SDK takes a local bundle only on a page on this machine (`localhost`, a name
 * under `.localhost`, `127.0.0.0/8` or `::1`), and then asks StepHook for nothing.
 *
 * The file is read again for each request, so a test can pull or change it between page loads.
 */
export async function serveLocalBundle(
  page: Page,
  options: LocalBundleOptions = {},
): Promise<void> {
  const file = resolve(options.file ?? PULLED);
  // Fails here, in the test, rather than as a page with no journeys.
  asLocal(readFileSync(file, 'utf8'));
  await page.route(LOCAL_BUNDLE, (route) =>
    route.fulfill({
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: asLocal(readFileSync(file, 'utf8')),
    }),
  );
}
