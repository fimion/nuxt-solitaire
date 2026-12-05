import type { Card } from "./card";

export type CleanUpFn = (cards: Card[]) => void | Promise<void>;

/**
 * Base Selection class shared across solitaire games.
 * Selections capture the card(s) being moved and an optional cleanUp callback
 * to remove them from their source pile after a validated action runs.
 */
export class BaseSelection {
  cards: Card[];
  cleanUp: CleanUpFn | null;
  hasAction: boolean;

  constructor(cards: Card[]) {
    this.cards = cards;
    this.cleanUp = null;
    this.hasAction = false;
  }

  selectedCard(): Card | undefined {
    return this.cards[0];
  }
}
