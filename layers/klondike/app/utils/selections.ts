import { BaseSelection } from "#layers/base-game/app/utils/selections";
import type { Card } from "#layers/base-game/app/utils/card";
import type { CardSuit } from "#layers/base-game/app/utils/constants";
import { useKlondikeDeckStore } from "../stores/deck";
import { useKlondikeFlopStore } from "../stores/flop";
import { useKlondikePlayStore } from "../stores/play";
import { useKlondikeFinalStore } from "../stores/final";

export class KlondikeDeckSelection extends BaseSelection {
  constructor(cards: Card[]) {
    super(cards);
    this.cleanUp = (c) => useKlondikeDeckStore().popFlop(c);
  }
}

export class KlondikeDeckResetSelection extends BaseSelection {
  constructor(cards: Card[]) {
    super(cards);
    this.cleanUp = () => useKlondikeFlopStore().resetDeck();
  }
}

export class KlondikeFlopSelection extends BaseSelection {
  constructor(card: Card) {
    super([card]);
    this.cleanUp = () => useKlondikeFlopStore().popCard();
  }
}

export class KlondikePlaySelection extends BaseSelection {
  constructor(stack: number, cards: Card[]) {
    super(cards);
    this.cleanUp = (c) => useKlondikePlayStore().spliceCards(stack, c);
  }
}

export class KlondikeFinalSelection extends BaseSelection {
  constructor(suit: CardSuit, card: Card) {
    super([card]);
    this.cleanUp = () => useKlondikeFinalStore().popCard(suit);
  }
}
