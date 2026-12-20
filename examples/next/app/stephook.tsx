'use client';

import { stephook } from '@stephook/sdk/browser';
import { useEffect } from 'react';

let started = false;

/** Starts StepHook once in the browser. It renders nothing. */
export function StepHook() {
  useEffect(() => {
    if (started) return;
    started = true;
    // The test build also puts the SDK on `window`, so that the Playwright helper in
    // `@stephook/sdk/testing` can listen to it. A production build does not.
    if (process.env.NEXT_PUBLIC_STEPHOOK_TEST === 'true') {
      (window as unknown as { stephook: typeof stephook }).stephook = stephook;
    }
    const siteKey = process.env.NEXT_PUBLIC_STEPHOOK_SITE_KEY;
    stephook.init(siteKey ? { siteKey } : {});
  }, []);
  return null;
}
