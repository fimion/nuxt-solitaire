import { defineStore } from "pinia";
import type { BaseAction } from "#layers/core/app/utils/actions";
import { createCompoundCommand } from "#layers/core/app/utils/history";
import type { Seed } from "#layers/core/app/utils/shuffle";
import type { SpiderCard, SpiderSuitCount } from "../utils/deck";
import { SpiderPlayStackAction } from "../utils/actions";
import { SpiderPlaySelection } from "../utils/selections";
import { SPIDER_DEAL_SIZE, useSpiderDeckStore } from "./deck";
import { useSpiderFinalStore } from "./final";
import {
  useSpiderHistoryStore,
  type SpiderClearRunCommand,
  type SpiderDealStockCommand,
  type SpiderMoveCardsCommand,
  type SpiderUndoCommand,
} from "./history";
import { SPIDER_COLUMNS, useSpiderPlayStore } from "./play";
import {
  SPIDER_CLASSIC_SCORE_RULES,
  useSpiderScoreStore,
  type SpiderScoringMode,
} from "./score";

export interface FlyingRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface FlyingRunAnimation {
  id: number;
  cards: SpiderCard[];
  fromRect: FlyingRect;
  toRect: FlyingRect;
  foundationIndex: number;
}

let nextFlyingRunId = 1;

function captureFlyingRects(
  stackIndex: number,
  foundationIndex: number,
): { fromRect: FlyingRect; toRect: FlyingRect } | null {
  if (typeof globalThis.document === "undefined") {
    return null;
  }
  if (
    globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  ) {
    return null;
  }
  const sourceEl =
    globalThis.document.querySelector(
      `[data-spider-column="${stackIndex}"] .card:last-of-type`,
    ) ??
    globalThis.document.querySelector(`[data-spider-column="${stackIndex}"]`);
  const targetEl = globalThis.document.querySelector(
    `[data-spider-foundation="${foundationIndex}"]`,
  );
  if (!sourceEl || !targetEl) {
    return null;
  }
  const src = sourceEl.getBoundingClientRect();
  const dst = targetEl.getBoundingClientRect();
  if (src.width === 0 || src.height === 0 || dst.width === 0 || dst.height === 0) {
    return null;
  }
  return {
    fromRect: {
      left: src.left,
      top: src.top,
      width: src.width,
      height: src.height,
    },
    toRect: {
      left: dst.left,
      top: dst.top,
      width: dst.width,
      height: dst.height,
    },
  };
}

export const useSpiderGameStore = defineStore("spider-game", {
  state: () => ({
    currentSelection: null as SpiderPlaySelection | null,
    dealBlockedMessage: null as string | null,
    flyingRuns: [] as FlyingRunAnimation[],
  }),
  getters: {
    selectedCard(state): SpiderCard | null {
      if (state.currentSelection && state.currentSelection.cards.length) {
        return state.currentSelection.cards[0] ?? null;
      }
      return null;
    },
  },
  actions: {
    selectCards(selection: SpiderPlaySelection | null) {
      this.dealBlockedMessage = null;
      this.currentSelection = selection;
    },

    /**
     * Checks `stackIndex` for a completed K->A same-suit run, clears it to the
     * foundation if present, applies +100 classic points, and returns the undo
     * sub-command for compounding.
     */
    checkAndClearRun(stackIndex: number): SpiderClearRunCommand | null {
      const playStore = useSpiderPlayStore();
      const finalStore = useSpiderFinalStore();
      const scoreStore = useSpiderScoreStore();

      const foundationIndex = finalStore.completedCount;
      const rects = captureFlyingRects(stackIndex, foundationIndex);

      const extracted = playStore.extractCompletedRun(stackIndex);
      if (!extracted) {
        return null;
      }

      if (rects) {
        this.flyingRuns.push({
          id: nextFlyingRunId++,
          cards: extracted.run,
          fromRect: rects.fromRect,
          toRect: rects.toRect,
          foundationIndex,
        });
      }

      finalStore.pushRun(extracted.run);
      const scoreDelta = scoreStore.applyDelta(
        SPIDER_CLASSIC_SCORE_RULES.completeRun,
        { countMove: false },
      );

      return {
        type: "clear-run",
        stack: stackIndex,
        flippedCard: extracted.flippedCard,
        scoreDelta,
      };
    },

    async moveCards(action: BaseAction) {
      this.dealBlockedMessage = null;
      if (!this.currentSelection) {
        return;
      }

      if (
        action instanceof SpiderPlayStackAction &&
        action.validate(this.currentSelection)
      ) {
        const playStore = useSpiderPlayStore();
        const scoreStore = useSpiderScoreStore();
        const historyStore = useSpiderHistoryStore();

        const fromStack = this.currentSelection.stack;
        const toStack = action.stack;
        const cards = this.currentSelection.cards;
        const flippedCard = playStore.willFlipOnSplice(fromStack, cards);

        if (action.action) {
          await action.action(cards);
        }
        if (this.currentSelection.cleanUp) {
          await this.currentSelection.cleanUp(cards);
        }

        const scoreDelta = scoreStore.applyDelta(
          SPIDER_CLASSIC_SCORE_RULES.move,
          { countMove: true },
        );

        const moveCommand: SpiderMoveCardsCommand = {
          type: "move-cards",
          fromStack,
          toStack,
          count: cards.length,
          flippedCard,
          scoreDelta,
        };

        const clearCommand = this.checkAndClearRun(toStack);
        if (clearCommand) {
          historyStore.push(
            createCompoundCommand<SpiderUndoCommand>([
              moveCommand,
              clearCommand,
            ]),
          );
        } else {
          historyStore.push(moveCommand);
        }
      }

      this.currentSelection = null;
    },

    /**
     * Deals 1 face-up card from the stock onto each of the 10 tableau columns.
     * Blocked if any column is empty unless `allowEmptyColumnDeal` is enabled.
     */
    dealFromStock(): boolean {
      this.currentSelection = null;
      const deckStore = useSpiderDeckStore();
      const playStore = useSpiderPlayStore();
      const scoreStore = useSpiderScoreStore();
      const historyStore = useSpiderHistoryStore();

      if (deckStore.deckEmpty) {
        return false;
      }

      if (!deckStore.allowEmptyColumnDeal && playStore.hasEmptyColumn) {
        this.dealBlockedMessage =
          "Fill all empty columns before dealing from the stock (or enable relaxed dealing in Options).";
        return false;
      }

      this.dealBlockedMessage = null;
      const dealtCards = deckStore.popDeal(SPIDER_DEAL_SIZE);
      if (dealtCards.length === 0) {
        return false;
      }

      const dealtCounts = Array<number>(SPIDER_COLUMNS).fill(0);
      dealtCards.forEach((card, index) => {
        const col = index % SPIDER_COLUMNS;
        card.faceUp = true;
        playStore.concatCards(col, [card]);
        dealtCounts[col] = (dealtCounts[col] ?? 0) + 1;
      });

      const scoreDelta = scoreStore.applyDelta(
        SPIDER_CLASSIC_SCORE_RULES.move,
        { countMove: true },
      );

      const dealCommand: SpiderDealStockCommand = {
        type: "deal-stock",
        dealtCounts,
        scoreDelta,
      };

      const clearCommands: SpiderClearRunCommand[] = [];
      for (let col = 0; col < SPIDER_COLUMNS; col++) {
        const cleared = this.checkAndClearRun(col);
        if (cleared) {
          clearCommands.push(cleared);
        }
      }

      if (clearCommands.length > 0) {
        historyStore.push(
          createCompoundCommand<SpiderUndoCommand>([
            dealCommand,
            ...clearCommands,
          ]),
        );
      } else {
        historyStore.push(dealCommand);
      }

      return true;
    },

    finishFlyingRun(id: number) {
      this.flyingRuns = this.flyingRuns.filter((run) => run.id !== id);
    },

    async undo(): Promise<boolean> {
      this.currentSelection = null;
      this.dealBlockedMessage = null;
      this.flyingRuns = [];
      return useSpiderHistoryStore().undo();
    },

    async newGame(seed?: Seed) {
      this.currentSelection = null;
      this.dealBlockedMessage = null;
      this.flyingRuns = [];
      const deckStore = useSpiderDeckStore();
      const playStore = useSpiderPlayStore();
      const finalStore = useSpiderFinalStore();
      const historyStore = useSpiderHistoryStore();
      const scoreStore = useSpiderScoreStore();

      historyStore.clear();
      scoreStore.reset();
      finalStore.newGame();
      playStore.newGame();
      deckStore.newGame(seed);
      await playStore.initPlayArea();
    },

    async ensureGameStarted() {
      const deckStore = useSpiderDeckStore();
      const playStore = useSpiderPlayStore();
      const finalStore = useSpiderFinalStore();

      const hasAnyCards =
        deckStore.cards.length > 0 ||
        playStore.stacks.some((s) => s.length > 0) ||
        finalStore.completedRuns.length > 0;

      if (!hasAnyCards) {
        await this.newGame();
      }
    },

    async replayGame() {
      const deckStore = useSpiderDeckStore();
      return this.newGame(deckStore.seed ?? undefined);
    },

    setSuitCount(count: SpiderSuitCount) {
      const deckStore = useSpiderDeckStore();
      deckStore.suitCount = count;
      return this.newGame();
    },

    setAllowEmptyColumnDeal(allow: boolean) {
      const deckStore = useSpiderDeckStore();
      deckStore.allowEmptyColumnDeal = allow;
      if (allow) {
        this.dealBlockedMessage = null;
      }
    },

    setScoringMode(mode: SpiderScoringMode) {
      const scoreStore = useSpiderScoreStore();
      scoreStore.setMode(mode);
      return this.newGame();
    },
  },
});
