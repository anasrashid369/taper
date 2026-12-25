import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Third-party MediaPipe runtime copied in by `npm run camera:setup` (git-ignored).
    "public/mediapipe/**",
    // Test output.
    "test-results/**",
    "playwright-report/**",
  ]),
]);

export default eslintConfig;
