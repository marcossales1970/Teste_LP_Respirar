import nextPlugin from "@next/eslint-plugin-next";
import tsParser from "@typescript-eslint/parser";
import tsPlugin from "@typescript-eslint/eslint-plugin";
import reactHooksPlugin from "eslint-plugin-react-hooks";

const nextRecommended = nextPlugin.configs.recommended.rules;
const nextCoreWebVitals = nextPlugin.configs["core-web-vitals"].rules;
const tsRecommended = tsPlugin.configs.recommended.rules;

const config = [
  { ignores: [".next/**", "node_modules/**", "out/**", "public/**", ".doc/**", ".agents/**", ".claude/**", ".codex/**", ".gemini/**"] },
  {
    files: ["**/*.{js,jsx,ts,tsx}"],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        ecmaVersion: "latest",
        sourceType: "module",
        ecmaFeatures: { jsx: true },
      },
    },
    plugins: {
      "@next/next": nextPlugin,
      "@typescript-eslint": tsPlugin,
      "react-hooks": reactHooksPlugin,
    },
    rules: {
      ...nextRecommended,
      ...nextCoreWebVitals,
      ...tsRecommended,
      ...reactHooksPlugin.configs.recommended.rules,
    },
    settings: {
      next: { rootDir: "." },
      react: { version: "detect" },
    },
  },
];

export default config;
