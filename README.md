[![Netlify Status](https://api.netlify.com/api/v1/badges/44a46847-4408-4ea0-a51f-c088adfee4d1/deploy-status)](https://app.netlify.com/sites/nuxt-solitaire/deploys)
# nuxt-solitaire

Ad-free offline-capable Solitaire PWA built with **Nuxt 4 Layers** (`ssr: false` + `@vite-pwa/nuxt`), migrated from [vue-solitaire](https://github.com/fimion/vue-solitaire).

Live site: [nuxt-solitaire.netlify.app](https://nuxt-solitaire.netlify.app)

## Architecture

pnpm workspace monorepo. Each solitaire variant is its own Nuxt 4 layer package and extends the shared `core` layer package; the app bundles the whole chain (`app` → `klondike` → `core`) into one build:

- **`packages/core/`** (`@nuxt-solitaire/core`) — Shared card components (`PlayingCard`, `CardStack`, `CardHolder`, `VerticalSpread`, `BaseModal`, `BaseSvg`, `DefaultCardFaces`, `NewGameButton`, `WinningConfetti`), base `Card`/`EmptyCard`, `BaseSelection`, `BaseAction`/`ClearSelectionAction`, SplitMix64 seeded shuffle utilities, constants, and base table CSS variables.
- **`packages/klondike/`** (`@nuxt-solitaire/klondike`) — Classic Klondike Solitaire extending `@nuxt-solitaire/core` with Klondike-specific `Action`/`Selection` subclasses, namespaced Pinia stores (`klondike-*`), components, and the `/klondike/` subfolder page (`app/pages/klondike/index.vue`).
- **`apps/app/`** (`@nuxt-solitaire/app`) — Nuxt 4 shell extending `@nuxt-solitaire/klondike`, rendering the game list at `/` and the shared layout (automatically populated via `app.config.ts` `solitaireGames`).

Layer packages are self-contained: each declares its own dependencies and can be consumed by any Nuxt app through `extends`. Code from `core` is reachable in consuming layers and the app via the `#layers/core` named-layer alias.

### Adding a New Game Layer

1. Create `packages/<game-name>/` with a `package.json` (`"main": "./nuxt.config.ts"`, dependency on `@nuxt-solitaire/core: workspace:*`) and a `nuxt.config.ts` extending `@nuxt-solitaire/core`. Add it as a `workspace:*` dependency of `apps/app` and to the app's `extends`.
2. Register metadata in `packages/<game-name>/app/app.config.ts` under `solitaireGames.<game-name>` with `route: "/<game-name>"`.
3. Extend `BaseSelection` and `BaseAction` for your game rules, create namespaced Pinia stores (`<game-name>-*`), and add `packages/<game-name>/app/pages/<game-name>/index.vue`.

## Development

pnpm is pinned via the `packageManager` field (use corepack).

```bash
pnpm install
pnpm dev
```

### Build, Typecheck, Lint, and Test

Root scripts delegate to the app package; `pnpm lint` runs ESLint across the whole workspace (the root config lints `packages/*`, the Nuxt-generated config in `apps/app` lints the app); the single vitest suite runs against the bundled app:

```bash
pnpm build
pnpm typecheck
pnpm lint
pnpm test:run
```

Target one workspace package with `pnpm --filter <package-name> <script>`.
