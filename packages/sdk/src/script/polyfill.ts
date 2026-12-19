/**
 * Stands in for the WebMCP polyfill in the script-tag build, which can't load code lazily without
 * leaving it unchecked by SRI. A site that offers WebMCP adds the official polyfill's own tag first.
 */
export default undefined;

throw new Error(
  'This browser has no WebMCP. Add the WebMCP polyfill tag before the StepHook tag: ' +
    'https://cdn.jsdelivr.net/npm/@w3c/webmcp-polyfill/dist/polyfill.js',
);
