<script setup lang="ts">
import { computed } from "vue";
import { CARD_SUITS } from "#layers/core/app/utils/constants";
import { useKlondikeFinalStore } from "../../stores/final";
import { useKlondikeGameStore } from "../../stores/game";

const finalStore = useKlondikeFinalStore();
const gameStore = useKlondikeGameStore();

const stacks = computed(() => finalStore.suits);

const gameIsWon = computed(() =>
  CARD_SUITS.every((suit) => finalStore.stacks[suit].length === 13),
);

function startNewGame() {
  gameStore.newGame();
}
</script>

<template>
  <div class="klondike-final-grid">
    <KlondikeFinalStack
      v-for="suit in stacks"
      :key="'final-stack-' + suit"
      :suit="suit"
    />
    <WinModal :open="gameIsWon" @new-game="startNewGame" />
  </div>
</template>

<style scoped>
.klondike-final-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  grid-column-gap: var(--grid-gap);
  grid-template-rows: 1fr;
  align-items: start;
  height: 100%;
}
</style>
