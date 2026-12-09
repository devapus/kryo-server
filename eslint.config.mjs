/**
 * Root ESLint configuration — lints shared packages and root-level files.
 * Apps have their own config extending the same base.
 */
import { baseConfig } from './packages/config/eslint.config.mjs';

export default baseConfig;
