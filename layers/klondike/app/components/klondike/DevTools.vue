<script setup lang="ts">
import { CARD_RANKS, CARD_SUITS } from "#layers/base-game/app/utils/constants";
import { Card } from "#layers/base-game/app/utils/card";
import { useKlondikeFinalStore } from "../../stores/final";
import { useKlondikePlayStore } from "../../stores/play";
import { useKlondikeFlopStore } from "../../stores/flop";
import { useKlondikeDeckStore } from "../../stores/deck";

const finalStore = useKlondikeFinalStore();
const playStore = useKlondikePlayStore();
const flopStore = useKlondikeFlopStore();
const deckStore = useKlondikeDeckStore();

function createWinCondition() {
  flopStore.resetDeck();
  deckStore.cards = [];
  for (let i = 0; i < 7; i++) {
    playStore.stacks[i] = [];
  }
  finalStore.newGame();
  CARD_SUITS.forEach((suit) => {
    CARD_RANKS.forEach((rank) => {
      const card = new Card(rank, suit);
      card.faceUp = true;
      finalStore.pushCard(suit, card);
    });
  });
}
</script>

<template>
  <span class="devtools">
    <button type="button" @click="createWinCondition">
      Create Win Condition
    </button>
  </span>
</template>

<style scoped>
.devtools {
  position: fixed;
  bottom: 0.5rem;
  right: 0.5rem;
}
</style>
