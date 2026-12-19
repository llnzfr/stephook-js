/** The browser engine the real-browser tests run in: `STEPHOOK_BROWSER` is chromium (default), firefox or webkit. */
import { chromium, firefox, webkit, type BrowserType } from 'playwright';

const engines: Record<string, BrowserType> = { chromium, firefox, webkit };
const name = process.env.STEPHOOK_BROWSER ?? 'chromium';

export const browserType: BrowserType =
  engines[name] ??
  (() => {
    throw new Error(`STEPHOOK_BROWSER must be chromium, firefox or webkit, not "${name}"`);
  })();
