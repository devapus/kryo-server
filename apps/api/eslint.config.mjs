/**
 * API ESLint configuration — extends the shared monorepo base.
 * NestJS decorators need no special treatment beyond the TypeScript rules.
 */
import { baseConfig } from '@kyro/config/eslint';

export default [
  ...baseConfig,
  {
    files: ['src/**/*.ts', 'test/**/*.ts'],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.test.json'],
      },
    },
  },
];
