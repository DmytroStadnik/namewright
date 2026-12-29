import js from "@eslint/js";
import stylistic from "@stylistic/eslint-plugin";
import reactHooks from "eslint-plugin-react-hooks";
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

/** Statements that stand on their own, such as an if or a forEach over several lines. */
const STEPS = ["block-like", "multiline-expression"];

export default defineConfig(
  globalIgnores(["**/dist", "**/node_modules", "packages/data/generated"]),
  { linterOptions: { reportUnusedDisableDirectives: "error" } },

  js.configs.recommended,

  // Layout. ESLint does the formatting too, so there is no Prettier.
  stylistic.configs.customize({
    indent: 2,
    quotes: "double",
    semi: true,
    commaDangle: "always-multiline",
    arrowParens: true,
    braceStyle: "1tbs",
    quoteProps: "consistent",
    jsx: true,
  }),
  {
    rules: {
      "@stylistic/max-len": ["error", {
        code: 100,
        ignoreUrls: true,
        ignoreStrings: true,
        ignoreTemplateLiterals: true,
        ignoreRegExpLiterals: true,
      }],
      // Braces always, with the body on its own line.
      "curly": ["error", "all"],
      "@stylistic/brace-style": ["error", "1tbs", { allowSingleLine: false }],
      // Blank lines between steps: around blocks and declarations, and before a return.
      // Declarations may stay together. Of the entries that match, the last one counts.
      "@stylistic/padding-line-between-statements": ["error",
        { blankLine: "always", prev: "*", next: [...STEPS, "const", "let", "return"] },
        { blankLine: "always", prev: [...STEPS, "const", "let"], next: "*" },
        { blankLine: "any", prev: ["const", "let"], next: ["const", "let"] },
      ],
      "@stylistic/quotes": ["error", "double", {
        avoidEscape: true, allowTemplateLiterals: "always",
      }],
      // These would spread letter tables and short JSX over many lines.
      "@stylistic/list-style": "off",
      "@stylistic/multiline-ternary": "off",
      "@stylistic/jsx-one-expression-per-line": "off",
      "@stylistic/operator-linebreak": ["error", "after", {
        overrides: { "?": "before", ":": "before" },
      }],
    },
  },

  {
    files: ["**/*.{ts,tsx}"],
    extends: [tseslint.configs.recommendedTypeChecked, tseslint.configs.stylisticTypeChecked],
    languageOptions: {
      parserOptions: {
        projectService: { allowDefaultProject: ["vitest.config.ts", "apps/web/vite.config.ts"] },
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      "@typescript-eslint/consistent-type-definitions": ["error", "type"],
      "@typescript-eslint/consistent-type-imports": ["error", { fixStyle: "inline-type-imports" }],
      // "_" marks a property that is only taken out of an object.
      "@typescript-eslint/no-unused-vars": ["error", {
        varsIgnorePattern: "^_$", argsIgnorePattern: "^_",
      }],
      "eqeqeq": "error",
    },
  },

  { files: ["apps/web/src/**/*.{ts,tsx}"], extends: [reactHooks.configs.flat.recommended] },
  // Runs in the browser as it is, outside the bundle.
  {
    files: ["apps/web/public/*.js"],
    languageOptions: {
      sourceType: "script",
      globals: { document: "readonly", localStorage: "readonly" },
    },
  },

  // The rules for core in CLAUDE.md: seeded randomness, and no React, Node or dataset.
  {
    files: ["packages/core/src/**/*.ts"],
    rules: {
      "no-restricted-properties": ["error", {
        object: "Math", property: "random", message: "Use the seeded Rng.",
      }],
      "no-restricted-globals": ["error", "process", "Buffer", "window", "document"],
      "no-restricted-imports": ["error", {
        patterns: [
          { group: ["react", "react-dom", "react/*", "react-dom/*"], message: "core has no interface." },
          { group: ["node:*", "fs", "path", "crypto"], message: "core must run in the browser." },
          { group: ["@namegen/data", "@namegen/data/*"], message: "Pass the dataset in." },
        ],
      }],
    },
  },
);
