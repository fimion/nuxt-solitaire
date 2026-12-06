// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: "2025-07-15",
  ssr: false,
  devtools: { enabled: true },
  extends: ["@nuxt-solitaire/klondike", "@nuxt-solitaire/spider"],

  modules: [
    "@pinia/nuxt",
    "pinia-plugin-persistedstate/nuxt",
    "@vite-pwa/nuxt",
    "@nuxt/eslint",
  ],

  piniaPluginPersistedstate: {
    storage: "localStorage",
  },

  pwa: {
    registerType: "autoUpdate",
    manifest: {
      name: "Nuxt Solitaire",
      short_name: "Solitaire",
      description: "Ad-free Solitaire games built with Nuxt 4 layers.",
      theme_color: "#008800",
      background_color: "#008800",
      display: "standalone",
      start_url: "/",
      scope: "/",
      icons: [
        {
          src: "/img/icons/android-chrome-192x192.png",
          sizes: "192x192",
          type: "image/png",
        },
        {
          src: "/img/icons/android-chrome-512x512.png",
          sizes: "512x512",
          type: "image/png",
        },
        {
          src: "/img/icons/android-chrome-512x512.png",
          sizes: "512x512",
          type: "image/png",
          purpose: "any maskable",
        },
      ],
    },
    generateSW: {
      globPatterns: ["**/*.{js,css,html,png,svg,ico}"],
      navigateFallback: "/",
      clientsClaim: true,
      skipWaiting: true,
      cleanupOutdatedCaches: true,
    },
    client: {
      installPrompt: true,
    },
    devOptions: {
      enabled: false,
      type: "module",
    },
  },

  nitro: {
    prerender: {
      routes: ["/"],
    },
  },

  app: {
    head: {
      htmlAttrs: {
        lang: "en",
      },
      title: "Nuxt Solitaire",
      meta: [
        { charset: "utf-8" },
        { name: "viewport", content: "width=device-width, initial-scale=1" },
        { name: "theme-color", content: "#008800" },
        {
          name: "description",
          content: "Ad-free Solitaire games built with Nuxt 4 layers.",
        },
      ],
      link: [
        { rel: "icon", type: "image/x-icon", href: "/favicon.ico" },
        {
          rel: "apple-touch-icon",
          href: "/img/icons/apple-touch-icon.png",
        },
      ],
    },
  },
});
