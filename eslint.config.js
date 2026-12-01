// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*'],
  },
  {
    // Reanimated shared values are mutable by design; the compiler rule flags
    // their assignment inside press handlers.
    files: ['src/components/fx.tsx'],
    rules: { 'react-hooks/immutability': 'off' },
  },
  {
    // Deliberate SSR-hydration gate: render a placeholder until mount.
    files: ['src/components/Icon.tsx'],
    rules: { 'react-hooks/set-state-in-effect': 'off' },
  },
]);
