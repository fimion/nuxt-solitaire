[![Netlify Status](https://api.netlify.com/api/v1/badges/44a46847-4408-4ea0-a51f-c088adfee4d1/deploy-status)](https://app.netlify.com/sites/nuxt-solitaire/deploys)
# nuxt-solitaire

Ad-free offline-capable Solitaire PWA built with **Nuxt 4 Layers** (`ssr: false` + `@vite-pwa/nuxt`), migrated from [vue-solitaire](https://github.com/fimion/vue-solitaire).

Live site: [nuxt-solitaire.netlify.app](https://nuxt-solitaire.netlify.app)

## Architecture

Each solitaire variant lives in its own Nuxt 4 layer under `layers/` and extends the shared `base-game` layer:

- **`layers/base-game/`** — Shared card components (`PlayingCard`, `CardStack`, `CardHolder`, `VerticalSpread`, `BaseModal`, `BaseSvg`, `DefaultCardFaces`, `NewGameButton`, `WinningConfetti`), base `Card`/`EmptyCard`, `BaseSelection`, `BaseAction`/`ClearSelectionAction`, SplitMix64 seeded shuffle utilities, constants, and base table CSS variables.
- **`layers/klondike/`** — Classic Klondike Solitaire extending `base-game` with Klondike-specific `Action`/`Selection` subclasses, namespaced Pinia stores (`klondike-*`), components, and the `/klondike/` subfolder page (`app/pages/klondike/index.vue`).
- **`app/`** — Root Nuxt 4 shell rendering the game list at `/` and shared layout (automatically populated via `app.config.ts` `solitaireGames`).

### Adding a New Game Layer

1. Create `layers/<game-name>/nuxt.config.ts` extending `../base-game`.
2. Register metadata in `layers/<game-name>/app/app.config.ts` under `solitaireGames.<game-name>` with `route: "/<game-name>"`.
3. Extend `BaseSelection` and `BaseAction` for your game rules, create namespaced Pinia stores (`<game-name>-*`), and add `layers/<game-name>/app/pages/<game-name>/index.vue`.

## Development

```bash
npm install
npm run dev
```

### Build, Typecheck, Lint, and Test

```bash
npm run build
npm run typecheck
npm run lint
npm run test:run
```
