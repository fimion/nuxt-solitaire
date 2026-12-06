import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const currentDir = dirname(fileURLToPath(import.meta.url));

export default defineNuxtConfig({
  // Named-layer alias: exposes this layer as #layers/core to consuming apps/layers.
  $meta: {
    name: "core",
  },
  css: [join(currentDir, "./app/assets/css/core.css")],
});