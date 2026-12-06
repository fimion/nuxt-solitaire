import { defineStore } from "pinia";
import type { Card } from "#layers/core/app/utils/card";
import type { BaseAction } from "#layers/core/app/utils/actions";
import type { BaseSelection } from "#layers/core/app/utils/selections";
import type { Seed } from "#layers/core/app/utils/shuffle";
import { useKlondikeDeckStore } from "./deck";
import { useKlondikeFlopStore } from "./flop";
import { useKlondikeFinalStore } from "./final";
import {
  captureKlondikeUndoCommand,
  useKlondikeHistoryStore,
} from "./history";
import { useKlondikePlayStore } from "./play";

export const useKlondikeGameStore = defineStore("klondike-game", {
  state: () => ({
    currentSelection: null as BaseSelection | null,
  }),
  getters: {
    selectedCard(state): Card | null {
      if (state.currentSelection && state.currentSelection.cards.length) {
        return state.currentSelection.cards[0] ?? null;
      }
      return null;
    },
  },
  actions: {
    selectCards(selection: BaseSelection | null) {
      this.currentSelection = selection;
    },
    async moveCards(action: BaseAction) {
      if (this.currentSelection) {
        if (action.validate(this.currentSelection)) {
          const undoCommand = captureKlondikeUndoCommand(
            this.currentSelection,
            action,
          );
          if (action.action) {
            await action.action(this.currentSelection.cards);
          }
          if (this.currentSelection?.cleanUp) {
            await this.currentSelection.cleanUp(this.currentSelection.cards);
          }
          if (undoCommand) {
            useKlondikeHistoryStore().push(undoCommand);
          }
        }
        this.currentSelection = null;
      }
    },
    async undo(): Promise<boolean> {
      this.currentSelection = null;
      return useKlondikeHistoryStore().undo();
    },
    async newGame(seed?: Seed) {
      this.currentSelection = null;
      const deckStore = useKlondikeDeckStore();
      const flopStore = useKlondikeFlopStore();
      const finalStore = useKlondikeFinalStore();
      const playStore = useKlondikePlayStore();
      const historyStore = useKlondikeHistoryStore();

      historyStore.clear();
      finalStore.newGame();
      playStore.newGame();
      flopStore.newGame();
      deckStore.newGame(seed);
      await playStore.initPlayArea();
    },
    async ensureGameStarted() {
      const deckStore = useKlondikeDeckStore();
      const flopStore = useKlondikeFlopStore();
      const finalStore = useKlondikeFinalStore();
      const playStore = useKlondikePlayStore();

      const hasAnyCards =
        deckStore.cards.length > 0 ||
        flopStore.cards.length > 0 ||
        flopStore.flop.length > 0 ||
        playStore.stacks.some((s) => s.length > 0) ||
        Object.values(finalStore.stacks).some((s) => s.length > 0);

      if (!hasAnyCards) {
        await this.newGame();
      }
    },
    async replayGame() {
      const deckStore = useKlondikeDeckStore();
      return this.newGame(deckStore.seed ?? undefined);
    },
    setCardsDrawn(value: number) {
      const deckStore = useKlondikeDeckStore();
      deckStore.cardsDrawn = value;
      return this.newGame();
    },
  },
});
