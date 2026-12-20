import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['dist/**', 'node_modules/**'] },
  js.configs.recommended,
  { files: ['src/**/*.js'], languageOptions: { globals: globals.browser } },
  { files: ['tools/*.mjs'], languageOptions: { globals: { ...globals.browser, ...globals.node } } },
  { rules: { 'no-console': 'error', 'no-empty': 'error', 'eqeqeq': 'error', 'no-unused-vars': 'error' } },
];
