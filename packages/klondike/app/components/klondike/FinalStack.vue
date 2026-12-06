<script setup lang="ts">
import { computed } from "vue";
import type { Card } from "#layers/core/app/utils/card";
import type { CardSuit } from "#layers/core/app/utils/constants";
import { startCardDrag } from "#layers/core/app/utils/dnd";
import { useDropTarget } from "#layers/core/app/composables/useDropTarget";
import { useKlondikeFinalStore } from "../../stores/final";
import { useKlondikeGameStore } from "../../stores/game";
import { useKlondikeSelection } from "../../composables/useKlondikeSelection";
import { KlondikeFinalStackAction } from "../../utils/actions";
import { KlondikeFinalSelection } from "../../utils/selections";

const props = defineProps<{
  suit: CardSuit;
}>();

const finalStore = useKlondikeFinalStore();
const gameStore = useKlondikeGameStore();
const { isSelected: checkIsSelected, currentSelection } =
  useKlondikeSelection();

const topCard = computed(() => finalStore.topCard(props.suit));
const deckEmpty = computed(() => finalStore.deckEmpty(props.suit));

function handleClick() {
  if (gameStore.selectedCard) {
    gameStore.moveCards(new KlondikeFinalStackAction(props.suit, topCard.value));
  } else if (!deckEmpty.value && !topCard.value.isEmpty) {
    gameStore.selectCards(new KlondikeFinalSelection(props.suit, topCard.value));
  }
}

function isSelected(card: Card) {
  return checkIsSelected(card);
}

function getDropAction() {
  return new KlondikeFinalStackAction(props.suit, topCard.value);
}

const { isDropTarget, onDragOver, onDragLeave, onDrop } = useDropTarget({
  canDrop: () =>
    Boolean(
      currentSelection.value && getDropAction().validate(currentSelection.value),
    ),
  onDrop: () => gameStore.moveCards(getDropAction()),
});

function dragStartHandler(event: DragEvent) {
  if (deckEmpty.value || topCard.value.isEmpty) {
    event.preventDefault();
    return;
  }
  const card = topCard.value;
  gameStore.selectCards(new KlondikeFinalSelection(props.suit, card));
  startCardDrag(event, card.card);
}

function dragEndHandler() {
  gameStore.selectCards(null);
}
</script>

<template>
  <CardStack
    :class="{ 'drop-target': isDropTarget }"
    @dragover="onDragOver"
    @dragleave="onDragLeave"
    @drop="onDrop"
  >
    <CardHolder v-if="deckEmpty" @click="handleClick">
      <BaseSvg>
        <use
          :xlink:href="'#' + suit + 'W'"
          class="placeholder"
          x="0"
          y="25"
          height="100"
          width="100"
        />
      </BaseSvg>
    </CardHolder>
    <PlayingCard
      v-else-if="!topCard.isEmpty"
      :card="topCard"
      :is-selected="isSelected(topCard)"
      draggable
      @click="handleClick"
      @dragstart="dragStartHandler"
      @dragend="dragEndHandler"
    />
  </CardStack>
</template>
