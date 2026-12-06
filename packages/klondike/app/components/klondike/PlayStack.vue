<script setup lang="ts">
import { computed } from "vue";
import { EmptyCard, type Card } from "#layers/core/app/utils/card";
import type { CardSuit } from "#layers/core/app/utils/constants";
import {
  ClearSelectionAction,
  type BaseAction,
} from "#layers/core/app/utils/actions";
import { startCardDrag } from "#layers/core/app/utils/dnd";
import { useDropTarget } from "#layers/core/app/composables/useDropTarget";
import type { BaseSelection } from "#layers/core/app/utils/selections";
import { useKlondikePlayStore } from "../../stores/play";
import { useKlondikeFinalStore } from "../../stores/final";
import { useKlondikeGameStore } from "../../stores/game";
import { useKlondikeSelection } from "../../composables/useKlondikeSelection";
import {
  KlondikePlayStackAction,
  KlondikeFinalStackAction,
} from "../../utils/actions";
import { KlondikePlaySelection } from "../../utils/selections";

const props = defineProps<{
  stack: number;
}>();

const playStore = useKlondikePlayStore();
const finalStore = useKlondikeFinalStore();
const gameStore = useKlondikeGameStore();
const { isSelected: checkIsSelected, currentSelection } =
  useKlondikeSelection();

const cards = computed(() => playStore.stacks[props.stack] ?? []);
const bottomCard = computed<Card | null>(() => {
  if (cards.value.length) {
    return cards.value[cards.value.length - 1] ?? null;
  }
  return null;
});

const selectedCard = computed(() => gameStore.selectedCard);

function moveCards(action: BaseAction) {
  gameStore.moveCards(action);
}

function selectCards(selection: BaseSelection) {
  gameStore.selectCards(selection);
}

function cardDisabled(card: Card) {
  return !card.faceUp;
}

function getFinalStackTopCard(suit: CardSuit) {
  return finalStore.topCard(suit);
}

function emptyClickHandler() {
  if (selectedCard.value) {
    moveCards(new KlondikePlayStackAction(props.stack, new EmptyCard()));
  }
}

function clickHandler(card: Card) {
  if (selectedCard.value) {
    if (bottomCard.value && card.card === bottomCard.value.card) {
      moveCards(new KlondikePlayStackAction(props.stack, card));
    } else {
      moveCards(new ClearSelectionAction());
    }
  } else if (card.faceUp) {
    const index = cards.value.findIndex((c) => c.card === card.card);
    if (index !== -1) {
      const selection = cards.value.slice(index);
      selectCards(new KlondikePlaySelection(props.stack, selection));
    }
  }
}

function dblClickHandler(card: Card) {
  if (bottomCard.value && bottomCard.value.card === card.card) {
    selectCards(new KlondikePlaySelection(props.stack, [card]));
    moveCards(
      new KlondikeFinalStackAction(card.suit, getFinalStackTopCard(card.suit)),
    );
  }
}

function isSelected(card: Card) {
  return checkIsSelected(card);
}

function getDropAction() {
  return new KlondikePlayStackAction(
    props.stack,
    bottomCard.value ?? new EmptyCard(),
  );
}

const { isDropTarget, onDragOver, onDragLeave, onDrop } = useDropTarget({
  canDrop: () =>
    Boolean(
      currentSelection.value && getDropAction().validate(currentSelection.value),
    ),
  onDrop: () => gameStore.moveCards(getDropAction()),
});

function dragStartHandler(event: DragEvent, card: Card) {
  if (!card.faceUp) {
    event.preventDefault();
    return;
  }
  const index = cards.value.findIndex((c) => c.card === card.card);
  if (index === -1) {
    event.preventDefault();
    return;
  }
  const draggedCards = cards.value.slice(index);
  selectCards(new KlondikePlaySelection(props.stack, draggedCards));
  startCardDrag(event, card.card, draggedCards.length);
}

function dragEndHandler() {
  gameStore.selectCards(null);
}
</script>

<template>
  <div @dragover="onDragOver" @dragleave="onDragLeave" @drop="onDrop">
    <CardHolder
      v-if="cards.length === 0"
      :class="{ 'drop-target': isDropTarget }"
      @click="emptyClickHandler"
    >
      <BaseSvg />
    </CardHolder>
    <VerticalSpread v-else>
      <PlayingCard
        v-for="card in cards"
        :key="card.card"
        :class="{ 'drop-target': isDropTarget && bottomCard?.card === card.card }"
        :card="card"
        :is-selected="isSelected(card)"
        :disabled="cardDisabled(card)"
        :draggable="card.faceUp"
        @click="clickHandler(card)"
        @dblclick="dblClickHandler(card)"
        @dragstart="dragStartHandler($event, card)"
        @dragend="dragEndHandler"
      />
    </VerticalSpread>
  </div>
</template>
