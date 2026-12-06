<script setup lang="ts">
import { computed } from "vue";
import { EmptyCard } from "#layers/core/app/utils/card";
import { ClearSelectionAction } from "#layers/core/app/utils/actions";
import { isValidSpiderRun, type SpiderCard } from "../../utils/deck";
import { SpiderPlayStackAction } from "../../utils/actions";
import { SpiderPlaySelection } from "../../utils/selections";
import { useSpiderPlayStore } from "../../stores/play";
import { useSpiderGameStore } from "../../stores/game";
import { useSpiderSelection } from "../../composables/useSpiderSelection";

const props = defineProps<{
  stack: number;
}>();

const playStore = useSpiderPlayStore();
const gameStore = useSpiderGameStore();
const { isSelected: checkIsSelected } = useSpiderSelection();

const cards = computed(() => playStore.stacks[props.stack] ?? []);
const bottomCard = computed<SpiderCard | null>(() => {
  if (cards.value.length) {
    return cards.value[cards.value.length - 1] ?? null;
  }
  return null;
});

const selectedCard = computed(() => gameStore.selectedCard);

function cardDisabled(card: SpiderCard) {
  return !card.faceUp;
}

function emptyClickHandler() {
  if (selectedCard.value) {
    gameStore.moveCards(new SpiderPlayStackAction(props.stack, new EmptyCard()));
  }
}

function clickHandler(card: SpiderCard) {
  if (selectedCard.value) {
    if (bottomCard.value && card.uid === bottomCard.value.uid) {
      gameStore.moveCards(new SpiderPlayStackAction(props.stack, card));
    } else {
      gameStore.moveCards(new ClearSelectionAction());
    }
    return;
  }

  if (card.faceUp) {
    const index = cards.value.findIndex((c) => c.uid === card.uid);
    if (index !== -1) {
      const candidateRun = cards.value.slice(index);
      if (isValidSpiderRun(candidateRun)) {
        gameStore.selectCards(
          new SpiderPlaySelection(props.stack, candidateRun),
        );
      }
    }
  }
}

function isSelected(card: SpiderCard) {
  return checkIsSelected(card);
}
</script>

<template>
  <div :data-spider-column="props.stack">
    <CardHolder v-if="cards.length === 0" @click="emptyClickHandler">
      <BaseSvg />
    </CardHolder>
    <VerticalSpread v-else>
      <PlayingCard
        v-for="card in cards"
        :key="card.uid"
        class="spider-card"
        :card="card"
        :is-selected="isSelected(card)"
        :disabled="cardDisabled(card)"
        @click="clickHandler(card)"
      />
    </VerticalSpread>
  </div>
</template>

<style scoped>
.spider-card {
  animation: spider-card-deal 160ms cubic-bezier(0.22, 1, 0.36, 1) both;
}

@keyframes spider-card-deal {
  from {
    opacity: 0;
    transform: translateY(-16px) scale(0.96);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .spider-card {
    animation: none;
  }
}
</style>
