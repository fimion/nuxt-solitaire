<script setup lang="ts">
import { computed } from "vue";
import { useSpiderDeckStore } from "../../stores/deck";
import { useSpiderGameStore } from "../../stores/game";

const deckStore = useSpiderDeckStore();
const gameStore = useSpiderGameStore();

const topCard = computed(() => deckStore.topCard);
const deckEmpty = computed(() => deckStore.deckEmpty);
const dealsRemaining = computed(() => deckStore.dealsRemaining);

function dealRow() {
  gameStore.dealFromStock();
}
</script>

<template>
  <div class="spider-stock">
    <CardStack>
      <CardHolder v-if="deckEmpty" />
      <PlayingCard
        v-else
        :key="topCard.isEmpty ? 'empty' : topCard.uid"
        :card="topCard"
        :is-selected="false"
        :aria-label="`Deal 10 cards from stock (${dealsRemaining} deals remaining)`"
        @click="dealRow"
      />
    </CardStack>
    <span class="deals-badge" aria-live="polite">
      {{ dealsRemaining }}
    </span>
  </div>
</template>

<style scoped>
.spider-stock {
  position: relative;
  height: 100%;
}

.deals-badge {
  position: absolute;
  bottom: 4px;
  right: 4px;
  background-color: rgba(0, 0, 0, 0.7);
  color: var(--color-white);
  font-size: 0.7rem;
  font-weight: 600;
  padding: 2px 5px;
  border-radius: 4px;
  pointer-events: none;
  z-index: 6;
}
</style>
