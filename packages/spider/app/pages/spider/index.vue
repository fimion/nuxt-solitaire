<script setup lang="ts">
import { computed, onMounted } from "vue";
import { parseSeedFromSearch } from "#layers/core/app/utils/shuffle";
import { useSpiderGameStore } from "../../stores/game";

useHead({
  title: "Spider Solitaire — Nuxt Solitaire",
});

const gameStore = useSpiderGameStore();
const dealBlockedMessage = computed(() => gameStore.dealBlockedMessage);
const flyingRuns = computed(() => gameStore.flyingRuns);

function handleFlyingRunDone(id: number) {
  gameStore.finishFlyingRun(id);
}

onMounted(() => {
  const invitedSeed = parseSeedFromSearch(globalThis.location?.search ?? "");
  if (invitedSeed === null) {
    gameStore.ensureGameStarted();
  }
});
</script>

<template>
  <div class="spider-page">
    <header class="spider-header">
      <SpiderHeaderArea />
    </header>
    <p v-if="dealBlockedMessage" class="deal-notice" role="status">
      {{ dealBlockedMessage }}
    </p>
    <main class="spider-board">
      <div class="spider-stock-slot">
        <SpiderStockArea />
      </div>
      <div class="spider-final-slot">
        <SpiderFinalArea />
      </div>
      <div class="spider-play-slot">
        <SpiderPlayArea />
      </div>
    </main>
    <Teleport v-if="flyingRuns.length > 0" to="#portal">
      <SpiderFlyingRun
        v-for="anim in flyingRuns"
        :key="anim.id"
        :animation="anim"
        @done="handleFlyingRunDone"
      />
    </Teleport>
  </div>
</template>

<style scoped>
.spider-page {
  --board-columns: 10;
  --card-width: min(
    var(--card-max-width),
    calc(
      (100cqi - (var(--grid-gap) * (var(--board-columns) + 1))) /
        var(--board-columns)
    )
  );
  --card-height: calc(var(--card-width) * var(--card-height-ratio));
  display: flex;
  flex-flow: column nowrap;
  align-items: center;
  width: 100%;
}

.spider-header {
  display: flex;
  justify-content: center;
  width: 100%;
  max-width: 1100px;
}

.deal-notice {
  margin: 0.25rem 0.75rem;
  padding: 0.4rem 0.75rem;
  border-radius: var(--hud-radius);
  background-color: var(--hud-bg);
  color: var(--color-white);
  font-size: 0.85rem;
  text-align: center;
}

.spider-board {
  background-color: var(--playing-mat);
  margin: 0;
  padding: var(--grid-gap);
  display: grid;
  grid-template-columns: repeat(10, minmax(20px, 100px));
  grid-template-rows: var(--card-height) 1fr;
  grid-gap: var(--grid-gap);
  max-width: 100%;
  box-sizing: border-box;
}

.spider-stock-slot {
  grid-column: 1 / span 1;
  grid-row-start: 1;
}

.spider-final-slot {
  grid-column: 3 / span 8;
  grid-row-start: 1;
}

.spider-play-slot {
  grid-column: 1 / span 10;
  grid-row-start: 2;
}
</style>
