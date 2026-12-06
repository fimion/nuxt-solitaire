import { defineStore } from "pinia";
import type { Card } from "#layers/core/app/utils/card";
import type { CardSuit } from "#layers/core/app/utils/constants";
import type { BaseAction } from "#layers/core/app/utils/actions";
import type { BaseSelection } from "#layers/core/app/utils/selections";
import {
  createHistoryStoreOptions,
  type UndoCommand,
  type UndoHandlers,
} from "#layers/core/app/utils/history";
import {
  KlondikeCardFlopAction,
  KlondikeDeckResetAction,
  KlondikeFinalStackAction,
  KlondikePlayStackAction,
} from "../utils/actions";
import {
  KlondikeDeckResetSelection,
  KlondikeDeckSelection,
  KlondikeFinalSelection,
  KlondikeFlopSelection,
  KlondikePlaySelection,
} from "../utils/selections";
import { useKlondikeDeckStore } from "./deck";
import { useKlondikeFinalStore } from "./final";
import { useKlondikeFlopStore } from "./flop";
import { useKlondikePlayStore } from "./play";

export type KlondikeCardSource =
  | { zone: "flop"; fromFlopArray: boolean }
  | { zone: "play"; stack: number; flippedCard: boolean }
  | { zone: "final"; suit: CardSuit };

export type KlondikeCardTarget =
  | { zone: "play"; stack: number }
  | { zone: "final"; suit: CardSuit };

export interface KlondikeDeckToFlopCommand extends UndoCommand<"deck-to-flop"> {
  count: number;
  previousFlopCount: number;
}

export interface KlondikeDeckResetCommand extends UndoCommand<"deck-reset"> {
  count: number;
  previousFlopCount: number;
}

export interface KlondikeMoveCardsCommand extends UndoCommand<"move-cards"> {
  from: KlondikeCardSource;
  to: KlondikeCardTarget;
  count: number;
}

export type KlondikeUndoCommand =
  | KlondikeDeckToFlopCommand
  | KlondikeDeckResetCommand
  | KlondikeMoveCardsCommand;

/**
 * Captures the minimal serializable delta for a validated Klondike move
 * BEFORE the move mutates the stores.
 */
export function captureKlondikeUndoCommand(
  selection: BaseSelection,
  action: BaseAction,
): KlondikeUndoCommand | null {
  if (selection.cards.length === 0) {
    return null;
  }

  const flopStore = useKlondikeFlopStore();

  if (
    selection instanceof KlondikeDeckSelection &&
    action instanceof KlondikeCardFlopAction
  ) {
    return {
      type: "deck-to-flop",
      count: selection.cards.length,
      previousFlopCount: flopStore.flop.length,
    };
  }

  if (
    selection instanceof KlondikeDeckResetSelection &&
    action instanceof KlondikeDeckResetAction
  ) {
    return {
      type: "deck-reset",
      count: selection.cards.length,
      previousFlopCount: flopStore.flop.length,
    };
  }

  let from: KlondikeCardSource | null = null;
  if (selection instanceof KlondikeFlopSelection) {
    from = {
      zone: "flop",
      fromFlopArray: flopStore.flop.length > 0,
    };
  } else if (selection instanceof KlondikePlaySelection) {
    const playStore = useKlondikePlayStore();
    from = {
      zone: "play",
      stack: selection.stack,
      flippedCard: playStore.willFlipOnSplice(selection.stack, selection.cards),
    };
  } else if (selection instanceof KlondikeFinalSelection) {
    from = {
      zone: "final",
      suit: selection.suit,
    };
  }

  let to: KlondikeCardTarget | null = null;
  if (action instanceof KlondikePlayStackAction) {
    to = {
      zone: "play",
      stack: action.stack,
    };
  } else if (action instanceof KlondikeFinalStackAction) {
    to = {
      zone: "final",
      suit: action.stack,
    };
  }

  if (!from || !to) {
    return null;
  }

  return {
    type: "move-cards",
    from,
    to,
    count: selection.cards.length,
  };
}

const klondikeUndoHandlers: UndoHandlers<KlondikeUndoCommand> = {
  "deck-to-flop": ({ count, previousFlopCount }) => {
    const deckStore = useKlondikeDeckStore();
    const flopStore = useKlondikeFlopStore();
    const restored = flopStore.undoFlop(count, previousFlopCount);
    deckStore.pushCardsFaceDown(restored);
  },

  "deck-reset": ({ count, previousFlopCount }) => {
    const deckStore = useKlondikeDeckStore();
    const flopStore = useKlondikeFlopStore();
    const restored = deckStore.spliceFromEnd(count);
    flopStore.restoreFromDeckReset(restored, previousFlopCount);
  },

  "move-cards": ({ from, to, count }) => {
    const playStore = useKlondikePlayStore();
    const finalStore = useKlondikeFinalStore();
    const flopStore = useKlondikeFlopStore();

    let movedCards: Card[] = [];
    if (to.zone === "play") {
      movedCards = playStore.popCards(to.stack, count);
    } else if (to.zone === "final") {
      const card = finalStore.takeTopCard(to.suit);
      if (card) {
        movedCards = [card];
      }
    }

    if (movedCards.length === 0) {
      return;
    }

    if (from.zone === "play") {
      playStore.restoreCards(from.stack, movedCards, from.flippedCard);
    } else if (from.zone === "flop") {
      const card = movedCards[0];
      if (card) {
        flopStore.pushCard(card, from.fromFlopArray);
      }
    } else if (from.zone === "final") {
      const card = movedCards[0];
      if (card) {
        finalStore.pushCard(from.suit, card);
      }
    }
  },
};

export const useKlondikeHistoryStore = defineStore(
  "klondike-history",
  createHistoryStoreOptions<KlondikeUndoCommand>(klondikeUndoHandlers),
);
