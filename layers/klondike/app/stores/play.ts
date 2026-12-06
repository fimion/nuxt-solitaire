import { defineStore } from "pinia";
import { EmptyCard, type Card } from "#layers/base-game/app/utils/card";
import { useKlondikeDeckStore } from "./deck";

const NUM_STACKS = 7;

function makeInitialStacks(): Card[][] {
  return Array.from({ length: NUM_STACKS }, () => []);
}

export const useKlondikePlayStore = defineStore("klondike-play", {
  state: () => ({
    stacks: makeInitialStacks(),
    ready: false,
  }),
  actions: {
    topCard(stackIndex: number): Card | EmptyCard {
      const cards = this.stacks[stackIndex];
      if (!cards || !cards.length) return new EmptyCard();
      return cards[cards.length - 1]!;
    },
    concatCards(stackIndex: number, newCards: Card[]) {
      const current = this.stacks[stackIndex] ?? [];
      this.stacks[stackIndex] = current.concat(newCards);
    },
    spliceCards(stackIndex: number, cards: Card[]) {
      const stack = this.stacks[stackIndex];
      const firstCard = cards[0];
      if (!stack || !firstCard) return;
      const index = stack.findIndex((c) => c.card === firstCard.card);
      if (index === -1) return;
      this.stacks[stackIndex] = stack.slice(0, index);
      const remaining = this.stacks[stackIndex];
      if (remaining && remaining.length) {
        const newTop = remaining[remaining.length - 1]!;
        if (!newTop.faceUp) {
          newTop.faceUp = true;
        }
      }
    },
    async initPlayArea() {
      const deckStore = useKlondikeDeckStore();

      for (let i = 0; i < NUM_STACKS; i++) {
        this.stacks[i] = [];
      }
      this.ready = false;

      const stacksReady = Array<boolean>(NUM_STACKS).fill(false);

      while (!this.ready) {
        for (let x = 0; x < NUM_STACKS; x++) {
          const stack = this.stacks[x]!;
          const stackLength = stack.length;
          if (stackLength < x + 1) {
            await new Promise((res) => setTimeout(res, 0));
            const newCard = deckStore.topCard;
            deckStore.popCard();
            if (!newCard.isEmpty) {
              if (stackLength === x) {
                newCard.faceUp = true;
                stacksReady[x] = true;
              }
              this.concatCards(x, [newCard]);
            }
          }
        }
        if (stacksReady.every(Boolean)) {
          this.ready = true;
        }
      }
    },
    newGame() {
      for (let i = 0; i < NUM_STACKS; i++) {
        this.stacks[i] = [];
      }
      this.ready = false;
    },
  },
  persist: true,
});
