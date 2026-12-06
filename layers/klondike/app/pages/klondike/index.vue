<script setup lang="ts">
import { onMounted } from "vue";
import { parseSeedFromSearch } from "#layers/base-game/app/utils/shuffle";
import { useKlondikeGameStore } from "../../stores/game";

useHead({
  title: "Klondike Solitaire — Nuxt Solitaire",
});

const gameStore = useKlondikeGameStore();
const isDev = import.meta.dev;

onMounted(() => {
  const invitedSeed = parseSeedFromSearch(globalThis.location?.search ?? "");
  if (invitedSeed === null) {
    gameStore.ensureGameStarted();
  }
});
</script>

<template>
  <div class="klondike-page">
    <header class="klondike-header">
      <KlondikeHeaderArea />
    </header>
    <main class="klondike-board">
      <div class="klondike-deck">
        <KlondikeDeckArea />
      </div>
      <div class="klondike-flop">
        <KlondikeFlopArea />
      </div>
      <div class="klondike-final">
        <KlondikeFinalArea />
      </div>
      <div class="klondike-play">
        <KlondikePlayArea />
      </div>
    </main>
    <KlondikeDevTools v-if="isDev" />
  </div>
</template>

<style scoped>
.klondike-page {
  display: flex;
  flex-flow: column nowrap;
  align-items: center;
  width: 100%;
}

.klondike-header {
  display: flex;
  justify-content: center;
  width: 100%;
  max-width: 780px;
}

.klondike-board {
  background-color: var(--playing-mat);
  margin: 0;
  padding: var(--grid-gap);
  display: grid;
  grid-template-columns: repeat(7, minmax(20px, 100px));
  grid-template-rows: var(--card-height) 1fr;
  grid-gap: var(--grid-gap);
}

.klondike-deck {
  grid-column: 1 / span 1;
  grid-row-start: 1;
}

.klondike-flop {
  grid-column: 2 / span 2;
  grid-row-start: 1;
}

.klondike-final {
  grid-column: 4 / span 4;
  grid-row-start: 1;
}

.klondike-play {
  grid-column: 1 / span 7;
  grid-row-start: 2;
}

@media screen and (min-width: 768px) {
  .klondike-board {
    grid-template-rows: 150px 1fr;
  }
}
</style>
