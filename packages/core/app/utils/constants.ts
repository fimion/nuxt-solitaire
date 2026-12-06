/**
 * Allowed card ranks in a standard 52-card deck.
 */
export type CardRank =
  | "A"
  | "2"
  | "3"
  | "4"
  | "5"
  | "6"
  | "7"
  | "8"
  | "9"
  | "10"
  | "J"
  | "Q"
  | "K";

/**
 * Allowed suits in a standard 52-card deck.
 */
export type CardSuit = "C" | "D" | "H" | "S";

/**
 * Property descriptor for read-only card attributes.
 */
export const READ_ONLY: PropertyDescriptor = Object.freeze({
  writable: false,
  configurable: false,
});

/**
 * Card ranks for a standard 52-card playing deck.
 */
export const CARD_RANKS: readonly CardRank[] = [
  "A",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "J",
  "Q",
  "K",
] as const;

/**
 * Card suits for a standard 52-card playing deck.
 */
export const CARD_SUITS: readonly CardSuit[] = ["C", "D", "H", "S"] as const;

/**
 * Red card suits.
 */
export const SUIT_RED = new Set<CardSuit>(["D", "H"]);

/**
 * Black card suits.
 */
export const SUIT_BLACK = new Set<CardSuit>(["C", "S"]);

/**
 * Lookup table mapping each suit to the set of opposite-colored suits.
 */
export const SUIT_OPPOSITES = new Map<CardSuit, Set<CardSuit>>([
  ["C", SUIT_RED],
  ["D", SUIT_BLACK],
  ["H", SUIT_BLACK],
  ["S", SUIT_RED],
]);

/**
 * Unicode symbols for each suit.
 */
export const SUIT_SYMBOLS: Record<CardSuit, string> = {
  H: "♥",
  D: "♦",
  C: "♣",
  S: "♠",
};

/**
 * Human-readable suit names.
 */
export const SUIT_NAMES: Record<CardSuit, string> = {
  H: "Hearts",
  D: "Diamonds",
  C: "Clubs",
  S: "Spades",
};

/**
 * Human-readable rank names.
 */
export const RANK_NAMES: Record<CardRank, string> = {
  A: "Ace",
  2: "Two",
  3: "Three",
  4: "Four",
  5: "Five",
  6: "Six",
  7: "Seven",
  8: "Eight",
  9: "Nine",
  10: "Ten",
  J: "Jack",
  Q: "Queen",
  K: "King",
};
