import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['**/node_modules/**', '**/dist/**', '**/.turbo/**', '**/.astro/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/scripts/**/*.mjs'],
    languageOptions: { globals: { process: 'readonly', console: 'readonly', URL: 'readonly' } },
  },
  {
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  {
    // Protocols change. Only the file that adapts one may name its API.
    files: ['packages/sdk/src/**/*.ts'],
    ignores: ['packages/sdk/src/drivers/webmcp/connection.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "Identifier[name='modelContext'], Literal[value='modelContext']",
          message: 'Only src/drivers/webmcp/connection.ts names the WebMCP API.',
        },
      ],
    },
  },
);
