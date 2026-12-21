/**
 * The script-tag build, `dist/browser.global.js`: the browser runtime in one file, for sites
 * without a build step. It reads its site key from its own tag and starts at once:
 *
 * ```html
 * <script src="https://cdn.jsdelivr.net/npm/@stephook/sdk@0.1.0/dist/browser.global.js"
 *   integrity="sha384-..." crossorigin="anonymous" data-site-key="sk_live_..."></script>
 * ```
 *
 * `window.stephook` is the same object `@stephook/sdk/browser` exports.
 */
import { createRecognizer } from '../agent';
import { createBeacon } from '../beacon';
import { createBundleClient } from '../bundle';
import { adapter } from '../adapters/webmcp';
import { engine } from '../engine';
import { adapter as link } from '../link';
import { links } from '../link/read';
import { createObserver } from '../observer';
import { performer } from '../perform';
import { createStephook } from '../shell';

// The same parts as `../browser`, imported outright: one file has nothing to load later.
const stephook = createStephook({
  engine,
  observer: createObserver(),
  createBundle: createBundleClient,
  createBeacon,
  install: 'script',
  adapters: { webmcp: () => Promise.resolve(adapter), url: () => Promise.resolve(link) },
  links,
  performer: () => Promise.resolve(performer),
  hasPage: () => true,
  recognize: createRecognizer,
});

const tag = document.currentScript;
const siteKey = tag instanceof HTMLScriptElement ? tag.dataset.siteKey : undefined;

(globalThis as unknown as { stephook: typeof stephook }).stephook = stephook;
stephook.init(siteKey ? { siteKey } : {});
