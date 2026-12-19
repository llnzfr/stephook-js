import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    validate: 'src/validate/index.ts',
    // Not in `exports`. A file of its own, so that a page's bundler can leave the converter out:
    // it is a library schema's way to JSON Schema, and a page only ever gets JSON Schema.
    convert: 'src/data.ts',
  },
  format: 'esm',
  platform: 'neutral',
  fixedExtension: false,
  dts: true,
});
