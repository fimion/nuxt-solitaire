<script setup lang="ts">
import { computed } from "vue";
import type { Card } from "#layers/base-game/app/utils/card";
import type { BaseAction } from "#layers/base-game/app/utils/actions";
import type { BaseSelection } from "#layers/base-game/app/utils/selections";
import { useKlondikeDeckStore } from "../../stores/deck";
import { useKlondikeFlopStore } from "../../stores/flop";
import { useKlondikeGameStore } from "../../stores/game";
import {
  KlondikeCardFlopAction,
  KlondikeDeckResetAction,
} from "../../utils/actions";
import {
  KlondikeDeckSelection,
  KlondikeDeckResetSelection,
} from "../../utils/selections";

const deckStore = useKlondikeDeckStore();
const flopStore = useKlondikeFlopStore();
const gameStore = useKlondikeGameStore();

const topCard = computed(() => deckStore.topCard as Card);
const deckEmpty = computed(() => deckStore.deckEmpty);
const nextFlop = computed(() => deckStore.nextFlop);
const getDeck = computed(() => flopStore.getDeck);

function moveCards(action: BaseAction) {
  gameStore.moveCards(action);
}

function selectCards(selection: BaseSelection) {
  gameStore.selectCards(selection);
}

function flipCard() {
  const flop = nextFlop.value;
  selectCards(new KlondikeDeckSelection(flop));
  moveCards(new KlondikeCardFlopAction());
}

function resetDeck() {
  const deck = getDeck.value;
  selectCards(new KlondikeDeckResetSelection(deck));
  moveCards(new KlondikeDeckResetAction());
}
</script>

<template>
  <CardStack>
    <CardHolder v-if="deckEmpty" @click="resetDeck" />
    <PlayingCard
      v-else
      :key="topCard.card"
      :card="topCard"
      :is-selected="false"
      @click="flipCard"
    />
  </CardStack>
</template>
