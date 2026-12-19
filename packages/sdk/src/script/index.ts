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
import { stephook } from '../browser';

const tag = document.currentScript;
const siteKey = tag instanceof HTMLScriptElement ? tag.dataset.siteKey : undefined;

(globalThis as unknown as { stephook: typeof stephook }).stephook = stephook;
stephook.init(siteKey ? { siteKey } : {});
