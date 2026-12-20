/**
 * Server helpers: `@stephook/sdk/server`. Server routes only. They use nothing but `fetch`,
 * `Request`, `Response` and `Headers`, so they run wherever those do.
 */
import { assertNotInPage } from './server/guard';

assertNotInPage();

export { brief, clearBriefs, type BriefOptions } from './server/brief';
