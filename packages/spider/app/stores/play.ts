import { defineStore } from "pinia";
import { EmptyCard } from "#layers/core/app/utils/card";
import { CARD_RANKS } from "#layers/core/app/utils/constants";
import { hasCompletedRunAtEnd, type SpiderCard } from "../utils/deck";
import { useSpiderDeckStore } from "./deck";

export const SPIDER_COLUMNS = 10;
const DEAL_ROW_DELAY_MS = 65;

let activeDealSession = 0;

function prefersReducedMotion(): boolean {
  return Boolean(
    globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
  );
}

function makeInitialStacks(): SpiderCard[][] {
  return Array.from({ length: SPIDER_COLUMNS }, () => []);
}

/**
 * Target initial card count per Spider column:
 * Columns 0-3 get 6 cards (5 face-down + 1 face-up);
 * Columns 4-9 get 5 cards (4 face-down + 1 face-up). Total = 54 cards.
 */
function targetInitialLength(columnIndex: number): number {
  return columnIndex < 4 ? 6 : 5;
}

export const useSpiderPlayStore = defineStore("spider-play", {
  state: () => ({
    stacks: makeInitialStacks(),
    ready: false,
  }),
  getters: {
    hasEmptyColumn(state): boolean {
      return state.stacks.some((stack) => stack.length === 0);
    },
  },
  actions: {
    topCard(stackIndex: number): SpiderCard | EmptyCard {
      const cards = this.stacks[stackIndex];
      if (!cards || !cards.length) return new EmptyCard();
      return cards[cards.length - 1]!;
    },
    concatCards(stackIndex: number, newCards: SpiderCard[]) {
      const current = this.stacks[stackIndex] ?? [];
      this.stacks[stackIndex] = current.concat(newCards);
    },
    spliceCards(stackIndex: number, cards: SpiderCard[]) {
      const stack = this.stacks[stackIndex];
      const firstCard = cards[0];
      if (!stack || !firstCard) return;
      const index = stack.findIndex((c) => c.uid === firstCard.uid);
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
    willFlipOnSplice(stackIndex: number, cards: SpiderCard[]): boolean {
      const stack = this.stacks[stackIndex];
      const firstCard = cards[0];
      if (!stack || !firstCard) return false;
      const index = stack.findIndex((c) => c.uid === firstCard.uid);
      if (index <= 0) return false;
      const exposedCard = stack[index - 1];
      return Boolean(exposedCard && !exposedCard.faceUp);
    },
    popCards(stackIndex: number, count: number): SpiderCard[] {
      const stack = this.stacks[stackIndex];
      if (!stack || count <= 0) return [];
      const splitIndex = Math.max(0, stack.length - count);
      const removed = stack.slice(splitIndex);
      this.stacks[stackIndex] = stack.slice(0, splitIndex);
      return removed;
    },
    restoreCards(
      stackIndex: number,
      cards: SpiderCard[],
      unflipTopCard: boolean,
    ) {
      const current = this.stacks[stackIndex] ?? [];
      if (unflipTopCard && current.length > 0) {
        const top = current[current.length - 1];
        if (top) {
          top.faceUp = false;
        }
      }
      this.stacks[stackIndex] = current.concat(cards);
    },
    /**
     * Checks if `stackIndex` ends with a complete face-up K->A same-suit run.
     * If so, removes those 13 cards, flips any newly exposed face-down card,
     * and returns `{ run, flippedCard }`. Otherwise returns null.
     */
    extractCompletedRun(
      stackIndex: number,
    ): { run: SpiderCard[]; flippedCard: boolean } | null {
      const stack = this.stacks[stackIndex];
      if (!stack || !hasCompletedRunAtEnd(stack)) {
        return null;
      }
      const splitIndex = stack.length - CARD_RANKS.length;
      const run = stack.slice(splitIndex);
      const remaining = stack.slice(0, splitIndex);
      this.stacks[stackIndex] = remaining;

      let flippedCard = false;
      if (remaining.length > 0) {
        const newTop = remaining[remaining.length - 1]!;
        if (!newTop.faceUp) {
          newTop.faceUp = true;
          flippedCard = true;
        }
      }

      return { run, flippedCard };
    },
    async initPlayArea() {
      const deckStore = useSpiderDeckStore();
      const session = ++activeDealSession;
      const animate = !prefersReducedMotion();

      for (let i = 0; i < SPIDER_COLUMNS; i++) {
        this.stacks[i] = [];
      }
      this.ready = false;

      const maxRows = 6;
      for (let row = 0; row < maxRows; row++) {
        if (session !== activeDealSession) {
          return;
        }
        for (let col = 0; col < SPIDER_COLUMNS; col++) {
          const target = targetInitialLength(col);
          if (row < target) {
            const card = deckStore.popCard();
            if (card) {
              card.faceUp = row === target - 1;
              this.concatCards(col, [card]);
            }
          }
        }
        if (animate && row < maxRows - 1) {
          await new Promise((res) => setTimeout(res, DEAL_ROW_DELAY_MS));
        }
      }

      if (session === activeDealSession) {
        this.ready = true;
      }
    },
    newGame() {
      for (let i = 0; i < SPIDER_COLUMNS; i++) {
        this.stacks[i] = [];
      }
      this.ready = false;
    },
  },
  persist: true,
});
