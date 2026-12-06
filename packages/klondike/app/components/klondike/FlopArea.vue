<script setup lang="ts">
import { computed } from "vue";
import type { Card } from "#layers/core/app/utils/card";
import type { CardSuit } from "#layers/core/app/utils/constants";
import {
  ClearSelectionAction,
  type BaseAction,
} from "#layers/core/app/utils/actions";
import { startCardDrag } from "#layers/core/app/utils/dnd";
import type { BaseSelection } from "#layers/core/app/utils/selections";
import { useKlondikeFlopStore } from "../../stores/flop";
import { useKlondikeFinalStore } from "../../stores/final";
import { useKlondikeGameStore } from "../../stores/game";
import { useKlondikeSelection } from "../../composables/useKlondikeSelection";
import { KlondikeFlopSelection } from "../../utils/selections";
import { KlondikeFinalStackAction } from "../../utils/actions";

const flopStore = useKlondikeFlopStore();
const finalStore = useKlondikeFinalStore();
const gameStore = useKlondikeGameStore();
const { isSelected: checkIsSelected, currentSelection } =
  useKlondikeSelection();

const flop = computed(() => flopStore.flop);
const topCard = computed(() => flopStore.topCard);
const isNotEmpty = computed(() => !topCard.value.isEmpty);

function moveCards(action: BaseAction) {
  gameStore.moveCards(action);
}

function selectCards(selection: BaseSelection) {
  gameStore.selectCards(selection);
}

function isTopCard(card: Card) {
  return !topCard.value.isEmpty && card.card === topCard.value.card;
}

function getFinalStackTopCard(suit: CardSuit) {
  return finalStore.topCard(suit);
}

function clickHandler(card: Card) {
  if (isTopCard(card)) {
    if (currentSelection.value) {
      moveCards(new ClearSelectionAction());
    } else {
      selectCards(new KlondikeFlopSelection(card));
    }
  }
}

function dblClickHandler(card: Card) {
  if (isTopCard(card)) {
    selectCards(new KlondikeFlopSelection(card));
    moveCards(
      new KlondikeFinalStackAction(card.suit, getFinalStackTopCard(card.suit)),
    );
  }
}

function isSelected(card: Card) {
  return checkIsSelected(card);
}

function dragStartHandler(event: DragEvent, card: Card) {
  if (!isTopCard(card)) {
    event.preventDefault();
    return;
  }
  selectCards(new KlondikeFlopSelection(card));
  startCardDrag(event, card.card);
}

function dragEndHandler() {
  gameStore.selectCards(null);
}
</script>

<template>
  <CardStack v-if="flop.length === 0" class="card-stack">
    <PlayingCard
      v-if="isNotEmpty && !topCard.isEmpty"
      :key="topCard.card"
      :card="topCard"
      :is-selected="isSelected(topCard)"
      draggable
      @dblclick="dblClickHandler(topCard)"
      @click="clickHandler(topCard)"
      @dragstart="dragStartHandler($event, topCard)"
      @dragend="dragEndHandler"
    />
  </CardStack>
  <div v-else class="card-flop">
    <PlayingCard
      v-for="card in flop"
      :key="card.card"
      :disabled="!isTopCard(card)"
      :draggable="isTopCard(card)"
      :card="card"
      :is-selected="isSelected(card)"
      @dblclick="dblClickHandler(card)"
      @click="clickHandler(card)"
      @dragstart="dragStartHandler($event, card)"
      @dragend="dragEndHandler"
    />
  </div>
</template>

<style scoped>
.card-stack {
  grid-column: 1 / span 3;
  grid-row-start: 1;
}

.card-flop {
  display: grid;
  grid-template-columns: repeat(6, 1fr) var(--grid-gap);
  grid-template-rows: 1fr;
  align-items: start;
  min-height: 100%;
}

.card-flop :deep(> *:first-of-type) {
  grid-column: 1 / span 3;
  z-index: 1;
  position: relative;
  grid-row-start: 1;
}

.card-flop :deep(> *:nth-of-type(2)) {
  grid-column: 2 / span 3;
  position: relative;
  grid-row-start: 1;
  z-index: 2;
}

.card-flop :deep(> *:nth-of-type(3)) {
  grid-column: 3 / span 3;
  position: relative;
  grid-row-start: 1;
  z-index: 2;
}
</style>
