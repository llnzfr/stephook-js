import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: { index: 'src/index.ts', validate: 'src/validate/index.ts' },
  format: 'esm',
  platform: 'neutral',
  fixedExtension: false,
  dts: true,
});
