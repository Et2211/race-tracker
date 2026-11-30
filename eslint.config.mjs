import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Names say what a value is: no single-letter variables or parameters ("_" marks an unused
  // parameter). id-length skips a prop destructured as `{ a }` (it counts it as a property), so a
  // selector catches those; object keys like `{ x, y }` in data are still fine.
  {
    rules: {
      "id-length": ["error", { min: 2, properties: "never", exceptions: ["_"] }],
      "no-restricted-syntax": [
        "error",
        { selector: "ObjectPattern > Property[shorthand=true][key.name=/^[A-Za-z]$/]", message: "Destructure a single-letter key into a descriptive name: { x: positionX }." },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    ".next-preview/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
