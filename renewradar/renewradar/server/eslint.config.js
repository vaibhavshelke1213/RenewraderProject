import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['node_modules/**', 'coverage/**'] },
  {
    files: ['src/**/*.js', 'test/**/*.js'],
    languageOptions: {
      globals: globals.node,
      sourceType: 'module',
    },
    rules: {
      ...js.configs.recommended.rules,
      'no-unused-vars': ['error', { args: 'all', argsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' }],
    },
  },
];
