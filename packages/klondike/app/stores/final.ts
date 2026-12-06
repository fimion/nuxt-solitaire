import { defineStore } from "pinia";
import { CARD_SUITS, type CardSuit } from "#layers/core/app/utils/constants";
import { EmptyCard, type Card } from "#layers/core/app/utils/card";

type SuitStacks = Record<CardSuit, Card[]>;

function makeInitialStacks(): SuitStacks {
  return {
    C: [],
    D: [],
    H: [],
    S: [],
  };
}

export const useKlondikeFinalStore = defineStore("klondike-final", {
  state: () => ({
    stacks: makeInitialStacks(),
  }),
  getters: {
    suits(): readonly CardSuit[] {
      return CARD_SUITS;
    },
  },
  actions: {
    topCard(suit: CardSuit): Card | EmptyCard {
      const cards = this.stacks[suit];
      if (!cards.length) return new EmptyCard();
      return cards[cards.length - 1]!;
    },
    deckEmpty(suit: CardSuit): boolean {
      return this.stacks[suit].length === 0;
    },
    pushCard(suit: CardSuit, card: Card) {
      this.stacks[suit].push(card);
    },
    popCard(suit: CardSuit) {
      this.stacks[suit].pop();
    },
    takeTopCard(suit: CardSuit): Card | undefined {
      return this.stacks[suit].pop();
    },
    newGame() {
      CARD_SUITS.forEach((suit) => {
        this.stacks[suit] = [];
      });
    },
  },
  persist: true,
});
