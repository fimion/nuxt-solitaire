import { Card, type EmptyCard } from "#layers/core/app/utils/card";
import {
  CARD_RANKS,
  type CardRank,
  type CardSuit,
} from "#layers/core/app/utils/constants";

export type SpiderSuitCount = 1 | 2 | 4;

/**
 * Spider Solitaire uses 104 cards (with duplicate rank/suit pairs), so each card
 * carries a unique, JSON-serializable `uid` for stable rendering and selection.
 */
export interface SpiderCard extends Card {
  uid: string;
}

export function createSpiderCard(
  rank: CardRank,
  suit: CardSuit,
  copyIndex: number,
): SpiderCard {
  const card = new Card(rank, suit) as SpiderCard;
  card.uid = `${copyIndex}-${rank}${suit}`;
  return card;
}

const SUIT_SETS: Record<SpiderSuitCount, readonly CardSuit[]> = {
  1: ["S", "S", "S", "S", "S", "S", "S", "S"],
  2: ["S", "H", "S", "H", "S", "H", "S", "H"],
  4: ["S", "H", "C", "D", "S", "H", "C", "D"],
};

/**
 * Creates an unshuffled 104-card Spider Solitaire deck for 1-, 2-, or 4-suit mode.
 */
export function createSpiderDeck(suitCount: SpiderSuitCount): SpiderCard[] {
  const suits = SUIT_SETS[suitCount];
  const deck: SpiderCard[] = [];
  suits.forEach((suit, copyIndex) => {
    CARD_RANKS.forEach((rank) => {
      deck.push(createSpiderCard(rank, suit, copyIndex));
    });
  });
  return deck;
}

/**
 * Returns true if `cards` is a non-empty face-up descending sequence of the same suit.
 */
export function isValidSpiderRun(cards: readonly SpiderCard[]): boolean {
  if (cards.length === 0) {
    return false;
  }
  const first = cards[0];
  if (!first || !first.faceUp) {
    return false;
  }
  for (let i = 1; i < cards.length; i++) {
    const prev = cards[i - 1]!;
    const curr = cards[i]!;
    if (!curr.faceUp || curr.suit !== prev.suit) {
      return false;
    }
    const prevIndex = CARD_RANKS.indexOf(prev.rank);
    const currIndex = CARD_RANKS.indexOf(curr.rank);
    if (prevIndex - currIndex !== 1) {
      return false;
    }
  }
  return true;
}

/**
 * Returns true if `movingTop` can be placed on `target` in Spider Solitaire:
 * - Any card/run can be placed on an empty column.
 * - Otherwise, `movingTop` must be exactly one rank lower than `target` (any suit).
 */
export function canPlaceOnSpiderTarget(
  movingTop: SpiderCard,
  target: SpiderCard | EmptyCard | null,
): boolean {
  if (!target) {
    return false;
  }
  if (target.isEmpty) {
    return true;
  }
  const targetIndex = CARD_RANKS.indexOf(target.rank);
  const movingIndex = CARD_RANKS.indexOf(movingTop.rank);
  return targetIndex - movingIndex === 1;
}

/**
 * Returns true if the last 13 cards of `stack` form a complete face-up K->A
 * same-suit descending run ready to be cleared to the foundation.
 */
export function hasCompletedRunAtEnd(stack: readonly SpiderCard[]): boolean {
  if (stack.length < CARD_RANKS.length) {
    return false;
  }
  const tail = stack.slice(stack.length - CARD_RANKS.length);
  const top = tail[0];
  const bottom = tail[tail.length - 1];
  if (!top || !bottom || top.rank !== "K" || bottom.rank !== "A") {
    return false;
  }
  return isValidSpiderRun(tail);
}
