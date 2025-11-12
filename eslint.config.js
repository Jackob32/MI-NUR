import js from '@eslint/js';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';

const SRC = ['src/**/*.{js,jsx}'];

export default [
  { ignores: ['dist/'] },
  js.configs.recommended,
  { files: SRC, ...react.configs.flat.recommended },
  // Vite's React plugin compiles JSX with the automatic runtime
  { files: SRC, ...react.configs.flat['jsx-runtime'] },
  {
    files: SRC,
    // Only the two hook rules: the plugin's recommended preset adds React
    // Compiler rules this class-and-hooks mix was not written for.
    plugins: { 'react-hooks': reactHooks },
    languageOptions: { globals: globals.browser },
    settings: { react: { version: 'detect' } },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
    },
  },
  {
    // The react-select component overrides receive react-select's own props
    // contract (selectProps, innerProps, innerRef…), which we don't own.
    files: ['src/components/autocomplete/Autocomplete.jsx'],
    rules: { 'react/prop-types': 'off' },
  },
  {
    files: ['test/**/*.js', '*.config.{js,mjs}'],
    languageOptions: { globals: globals.node },
  },
];
