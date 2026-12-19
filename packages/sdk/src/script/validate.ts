/** Stands in for the validator in the script-tag build: debug checks need the npm package. */
export function validateJourney(): never {
  throw new Error('Debug checks need the npm package: import @stephook/sdk/browser in your build.');
}
