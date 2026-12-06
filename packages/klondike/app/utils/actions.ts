import {
  CARD_RANKS,
  SUIT_OPPOSITES,
  type CardSuit,
} from "#layers/core/app/utils/constants";
import type { Card, EmptyCard } from "#layers/core/app/utils/card";
import { BaseAction } from "#layers/core/app/utils/actions";
import type { BaseSelection } from "#layers/core/app/utils/selections";
import { useKlondikeFlopStore } from "../stores/flop";
import { useKlondikeDeckStore } from "../stores/deck";
import { useKlondikePlayStore } from "../stores/play";
import { useKlondikeFinalStore } from "../stores/final";

export class KlondikeCardFlopAction extends BaseAction {
  constructor() {
    super((cards) => useKlondikeFlopStore().flopCards(cards));
  }
}

export class KlondikeDeckResetAction extends BaseAction {
  constructor() {
    super((cards) => useKlondikeDeckStore().resetDeck(cards));
  }
}

export class KlondikePlayStackAction extends BaseAction {
  readonly stack: number;

  constructor(stack: number, target: Card | EmptyCard | null) {
    super((cards) => useKlondikePlayStore().concatCards(stack, cards));
    this.stack = stack;
    this.target = target;
  }

  override validate(selection: BaseSelection): boolean {
    const selected = selection.selectedCard();
    if (!selected || !this.target) return false;
    if (this.target.isEmpty) {
      return selected.rank === "K";
    }

    const selectedIndex = CARD_RANKS.indexOf(selected.rank);
    const targetIndex = CARD_RANKS.indexOf(this.target.rank);
    const isOpposite =
      SUIT_OPPOSITES.get(selected.suit)?.has(this.target.suit) ?? false;
    const isNext = targetIndex - selectedIndex === 1;

    return isOpposite && isNext;
  }
}

export class KlondikeFinalStackAction extends BaseAction {
  stack: CardSuit;

  constructor(stack: CardSuit, target: Card | EmptyCard) {
    super((cards) => {
      const card = cards[0];
      if (card) {
        useKlondikeFinalStore().pushCard(stack, card);
      }
    });
    this.stack = stack;
    this.target = target;
  }

  override validate(selection: BaseSelection): boolean {
    if (selection.cards.length !== 1) {
      return false;
    }
    const selected = selection.selectedCard();
    if (!selected || selected.suit !== this.stack) {
      return false;
    }
    if (!this.target || this.target.isEmpty) {
      return selected.rank === "A";
    }
    const targetRankIndex = CARD_RANKS.indexOf(this.target.rank);
    const selectedRankIndex = CARD_RANKS.indexOf(selected.rank);

    return selectedRankIndex - targetRankIndex === 1;
  }
}
