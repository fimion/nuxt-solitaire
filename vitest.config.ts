import { defineConfig } from "vitest/config";
import { defineVitestProject } from "@nuxt/test-utils/config";
import { playwright } from "@vitest/browser-playwright";

/**
 * Specs that need real layout (pointer DnD hit-testing via
 * `document.elementFromPoint`, responsive CSS grid geometry) run in browser
 * mode via Playwright. Everything else stays on happy-dom.
 */
const browserSpecs = [
  "packages/core/app/composables/useDropTarget.spec.ts",
  "packages/klondike/app/components/klondike/dnd.spec.ts",
  "packages/klondike/app/components/klondike/FlopArea.spec.ts",
  "packages/spider/app/components/spider/dnd.spec.ts",
];

export default defineConfig({
  test: {
    projects: [
      await defineVitestProject({
        test: {
          name: "unit",
          environmentOptions: {
            nuxt: {
              rootDir: "./apps/app",
              domEnvironment: "happy-dom",
            },
          },
          exclude: [
            "**/node_modules/**",
            "**/dist/**",
            "**/.output/**",
            "**/.nuxt/**",
            ...browserSpecs,
          ],
        },
      }),
      await defineVitestProject({
        test: {
          name: "dnd-browser",
          include: browserSpecs,
          environmentOptions: {
            nuxt: {
              rootDir: "./apps/app",
            },
          },
          browser: {
            enabled: true,
            provider: playwright({
              contextOptions: { viewport: { width: 1024, height: 640 } },
            }),
            instances: [{ browser: "chromium" }],
            headless: true,
          },
        },
      }),
    ],
  },
});