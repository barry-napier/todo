import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";

const outside = ["document", "window", "localStorage", "indexedDB", "fetch", "navigator", "setTimeout", "setInterval", "performance", "crypto"];

export default defineConfig(
  { ignores: ["dist", "node_modules"] },
  { files: ["**/*.ts"], extends: [tseslint.configs.strictTypeChecked], languageOptions: { parserOptions: { projectService: true } } },
  {
    // The rules of the app: same input, same answer. No clock, no chance, no browser.
    files: ["src/core/**"],
    rules: {
      "no-restricted-globals": ["error", ...outside.map((name) => ({ name, message: "src/core cannot reach outside itself. Pass it in." }))],
      "no-restricted-syntax": ["error",
        { selector: "MemberExpression[object.name='Date'][property.name='now']", message: "Pass the time in." },
        { selector: "NewExpression[callee.name='Date'][arguments.length=0]", message: "Pass the time in." },
        { selector: "CallExpression[callee.name='Date']", message: "Pass the time in." },
        { selector: "MemberExpression[object.name='Math'][property.name='random']", message: "Pass the random value in." }],
      "no-restricted-imports": ["error", { patterns: [{ group: ["../*"], message: "src/core only imports from src/core." }] }],
    },
  },
);
