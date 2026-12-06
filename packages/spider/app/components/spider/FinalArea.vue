<script setup lang="ts">
import { computed } from "vue";
import { SPIDER_TOTAL_RUNS, useSpiderFinalStore } from "../../stores/final";
import { useSpiderGameStore } from "../../stores/game";

const finalStore = useSpiderFinalStore();
const gameStore = useSpiderGameStore();

const slots = computed(() =>
  Array.from(
    { length: SPIDER_TOTAL_RUNS },
    (_, i) => finalStore.completedRuns[i] ?? null,
  ),
);

const flyingFoundationIndices = computed(
  () => new Set(gameStore.flyingRuns.map((run) => run.foundationIndex)),
);

const gameIsWon = computed(() => finalStore.isWon);

function startNewGame() {
  gameStore.newGame();
}
</script>

<template>
  <div class="spider-final-grid">
    <CardStack
      v-for="(run, index) in slots"
      :key="'spider-final-' + index"
      :data-spider-foundation="index"
    >
      <CardHolder
        v-if="!run || run.length === 0 || flyingFoundationIndices.has(index)"
      >
        <BaseSvg />
      </CardHolder>
      <PlayingCard
        v-else
        :key="run[0]!.uid"
        :card="run[0]!"
        :is-selected="false"
        disabled
      />
    </CardStack>

    <WinModal :open="gameIsWon" @new-game="startNewGame" />
  </div>
</template>

<style scoped>
.spider-final-grid {
  display: grid;
  grid-template-columns: repeat(8, 1fr);
  grid-column-gap: var(--grid-gap);
  grid-template-rows: 1fr;
  align-items: start;
  height: 100%;
}
</style>
