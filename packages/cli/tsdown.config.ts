import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: { cli: 'src/cli.ts' },
  format: 'esm',
  platform: 'node',
  fixedExtension: false,
  dts: false,
  // Nothing at run time but Node itself, so `npx stephook` installs one package.
  deps: { alwaysBundle: [/.*/] },
  outputOptions: { banner: '#!/usr/bin/env node' },
});
