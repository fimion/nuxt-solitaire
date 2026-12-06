// @ts-check
// Workspace lint config for the layer packages (packages/*).
// Files under apps/app resolve to the Nuxt-generated config in
// apps/app/eslint.config.ts instead: ESLint picks the nearest eslint.config.*
// per file, so `eslint .` at the repo root lints the whole workspace.
import eslint from "@eslint/js";
import tseslint from "typescript-eslint";
import vue from "eslint-plugin-vue";

export default tseslint.config(
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  vue.configs["flat/essential"],
  {
    files: ["packages/**/*.{ts,vue}"],
    languageOptions: {
      parserOptions: {
        parser: tseslint.parser,
      },
    },
    rules: {
      // Nuxt auto-imports (ref, computed, useRoute, ...) are not declared in
      // package code; TypeScript catches real undefined-symbol errors.
      "no-undef": "off",
      // TypeScript-aware unused-vars; `_`-prefixed identifiers are intentional.
      "no-unused-vars": "off",
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
        },
      ],
      // Consistent with the relaxations in apps/app/eslint.config.ts.
      "vue/html-self-closing": "off",
      "vue/multi-word-component-names": "off",
    },
  },
);