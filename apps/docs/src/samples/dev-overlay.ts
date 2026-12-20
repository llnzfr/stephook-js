import { stephook } from '@stephook/sdk/browser';

stephook.init({ siteKey: 'us1_abc123', debug: true });

// Only in development: a production build never imports the overlay.
if (import.meta.env.DEV) {
  const { overlay } = await import('@stephook/sdk/dev');
  overlay(stephook);
}
