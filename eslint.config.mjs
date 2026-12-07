import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Uploaded photos are served from /media and already resized client-side,
      // so plain <img> is intentional (next/image would need a custom loader).
      "@next/next/no-img-element": "off",
    },
  },
  globalIgnores([".next/**", ".next-old/**", "out/**", "build/**", "next-env.d.ts", "storage/**", "client-tour/**"]),
]);

export default eslintConfig;
