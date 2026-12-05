import {
  SUIT_NAMES,
  RANK_NAMES,
  SUIT_SYMBOLS,
  READ_ONLY,
  type CardRank,
  type CardSuit,
} from "./constants";

/**
 * A standard representation of a playing card.
 */
export class Card {
  faceUp: boolean;
  readonly card: string;
  readonly rank: CardRank;
  readonly suit: CardSuit;
  readonly symbol: string;
  readonly readableName: string;
  readonly isEmpty: false;

  constructor(rank: CardRank, suit: CardSuit) {
    this.faceUp = false;
    this.card = rank + suit;
    this.rank = rank;
    this.suit = suit;
    this.symbol = SUIT_SYMBOLS[suit];
    this.readableName = `${RANK_NAMES[rank]} of ${SUIT_NAMES[suit]}`;
    this.isEmpty = false;

    Object.defineProperties(this, {
      card: READ_ONLY,
      rank: READ_ONLY,
      suit: READ_ONLY,
      symbol: READ_ONLY,
      readableName: READ_ONLY,
      isEmpty: READ_ONLY,
    });
  }
}

/**
 * Represents an empty card slot.
 */
export class EmptyCard {
  readonly isEmpty: true;

  constructor() {
    this.isEmpty = true;
    Object.defineProperty(this, "isEmpty", READ_ONLY);
  }
}

export type CardLike = Card | EmptyCard;
