import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist', 'node_modules', 'app', 'tests'] },
  ...tseslint.configs.recommended,
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      complexity: ['error', 5],
      'no-console': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/ban-ts-comment': 'error',
    },
  },
  { files: ['src/**/*.ts'], ignores: ['src/__tests__/**'], rules: { 'max-lines-per-function': ['error', { max: 30, skipBlankLines: true, skipComments: true }] } },
  { files: ['src/**/*.tsx'], rules: { 'max-lines': ['error', { max: 160, skipBlankLines: true }] } },
);
