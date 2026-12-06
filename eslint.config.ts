// @ts-check
import withNuxt from "./.nuxt/eslint.config.mjs";

export default withNuxt({
  rules: {
    // Allow single-word or simple template formatting consistent with existing components
    "vue/html-self-closing": "off",
    "vue/multi-word-component-names": "off",
  },
});
