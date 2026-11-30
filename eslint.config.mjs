import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // The Supabase client is used untyped in places: warn so new code gets typed, but do not block.
      '@typescript-eslint/no-explicit-any': 'warn',
      // "mounted" and one-time browser reads after hydration are intentional here.
      'react-hooks/set-state-in-effect': 'off',
    },
  },
  globalIgnores(['.next/**', 'out/**', 'build/**', 'coverage/**', 'test-results/**', 'playwright-report/**', 'next-env.d.ts', 'public/**', 'scripts/**']),
]);
