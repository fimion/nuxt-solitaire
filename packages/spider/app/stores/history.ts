import { defineStore } from "pinia";
import {
  createHistoryStoreOptions,
  type UndoCommand,
  type UndoHandlers,
} from "#layers/core/app/utils/history";
import type { SpiderCard } from "../utils/deck";
import { useSpiderDeckStore } from "./deck";
import { useSpiderFinalStore } from "./final";
import { useSpiderPlayStore } from "./play";
import { useSpiderScoreStore } from "./score";

export interface SpiderMoveCardsCommand extends UndoCommand<"move-cards"> {
  fromStack: number;
  toStack: number;
  count: number;
  flippedCard: boolean;
  scoreDelta?: number;
}

export interface SpiderDealStockCommand extends UndoCommand<"deal-stock"> {
  /** Number of cards dealt onto each column (index 0..9). */
  dealtCounts: number[];
  scoreDelta?: number;
}

export interface SpiderClearRunCommand extends UndoCommand<"clear-run"> {
  stack: number;
  flippedCard: boolean;
  scoreDelta?: number;
}

export type SpiderUndoCommand =
  | SpiderMoveCardsCommand
  | SpiderDealStockCommand
  | SpiderClearRunCommand;

const spiderUndoHandlers: UndoHandlers<SpiderUndoCommand> = {
  "move-cards": ({ fromStack, toStack, count, flippedCard, scoreDelta }) => {
    const playStore = useSpiderPlayStore();
    const movedCards = playStore.popCards(toStack, count);
    if (movedCards.length > 0) {
      playStore.restoreCards(fromStack, movedCards, flippedCard);
    }
    useSpiderScoreStore().revertDelta(scoreDelta ?? 0, { countMove: true });
  },

  "deal-stock": ({ dealtCounts, scoreDelta }) => {
    const playStore = useSpiderPlayStore();
    const deckStore = useSpiderDeckStore();
    const restored: SpiderCard[] = [];

    for (let col = 0; col < dealtCounts.length; col++) {
      const count = dealtCounts[col] ?? 0;
      if (count > 0) {
        const popped = playStore.popCards(col, count);
        restored.push(...popped);
      }
    }

    if (restored.length > 0) {
      deckStore.pushDealFaceDown(restored);
    }
    useSpiderScoreStore().revertDelta(scoreDelta ?? 0, { countMove: true });
  },

  "clear-run": ({ stack, flippedCard, scoreDelta }) => {
    const finalStore = useSpiderFinalStore();
    const playStore = useSpiderPlayStore();
    const run = finalStore.popRun();
    if (run && run.length > 0) {
      playStore.restoreCards(stack, run, flippedCard);
    }
    useSpiderScoreStore().revertDelta(scoreDelta ?? 0, { countMove: false });
  },
};

export const useSpiderHistoryStore = defineStore(
  "spider-history",
  createHistoryStoreOptions<SpiderUndoCommand>(spiderUndoHandlers),
);
