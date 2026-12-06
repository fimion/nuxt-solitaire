import { defineStore } from "pinia";
import { EmptyCard } from "#layers/core/app/utils/card";
import {
  generateSeed,
  normalizeSeed,
  shuffle,
  type Seed,
} from "#layers/core/app/utils/shuffle";
import {
  createSpiderDeck,
  type SpiderCard,
  type SpiderSuitCount,
} from "../utils/deck";

export const SPIDER_DEAL_SIZE = 10;

export const useSpiderDeckStore = defineStore("spider-deck", {
  state: () => ({
    cards: [] as SpiderCard[],
    /** Number of suits in play: 1 (Easy), 2 (Medium), or 4 (Hard). */
    suitCount: 1 as SpiderSuitCount,
    /** Relaxed mode toggle: when true, allows dealing even if a tableau column is empty. */
    allowEmptyColumnDeal: false,
    /** The 64-bit seed that identifies the current game shuffle. */
    seed: null as bigint | null,
  }),
  getters: {
    topCard(state): SpiderCard | EmptyCard {
      if (!state.cards.length) return new EmptyCard();
      return state.cards[state.cards.length - 1]!;
    },
    deckEmpty(state): boolean {
      return state.cards.length === 0;
    },
    dealsRemaining(state): number {
      return Math.ceil(state.cards.length / SPIDER_DEAL_SIZE);
    },
  },
  actions: {
    newGame(seed: Seed = generateSeed()) {
      this.seed = normalizeSeed(seed);
      this.cards = shuffle(createSpiderDeck(this.suitCount), this.seed);
    },
    popCard(): SpiderCard | undefined {
      return this.cards.pop();
    },
    /**
     * Pops up to `count` cards from the top of the stock for a stock deal.
     */
    popDeal(count = SPIDER_DEAL_SIZE): SpiderCard[] {
      const dealt: SpiderCard[] = [];
      for (let i = 0; i < count; i++) {
        const card = this.cards.pop();
        if (!card) break;
        dealt.push(card);
      }
      return dealt;
    },
    /**
     * Restores dealt cards face-down back onto the stock in exact reverse order
     * so subsequent deals produce the exact same cards.
     */
    pushDealFaceDown(cards: SpiderCard[]) {
      for (const card of cards.toReversed()) {
        card.faceUp = false;
        this.cards.push(card);
      }
    },
  },
  persist: {
    serializer: {
      serialize: (state) =>
        JSON.stringify(state, (_key, value) =>
          typeof value === "bigint" ? value.toString() : value,
        ),
      deserialize: (raw) => {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.seed !== null && parsed.seed !== undefined) {
          try {
            parsed.seed = BigInt(parsed.seed);
          } catch {
            parsed.seed = null;
          }
        }
        return parsed;
      },
    },
  },
});
