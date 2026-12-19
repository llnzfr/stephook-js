/**
 * Server helpers: `@stephook/sdk/server`. Server routes only. The first helper, `brief()`, comes in
 * its own change; until then this entry holds only its guard.
 */
import { assertNotInPage } from './server/guard';

assertNotInPage();

/** The name of this entry point. A placeholder until the first helper lands. */
export const entry = 'server';
