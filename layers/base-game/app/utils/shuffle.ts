import { CARD_RANKS, CARD_SUITS } from "./constants";
import { Card } from "./card";

/**
 * A seed value accepted by the SplitMix64 PRNG (64-bit bigint, integer number, or decimal string).
 */
export type Seed = bigint | number | string;

/** 64-bit unsigned bitmask (2^64 - 1 = 0xffffffffffffffffn) to wrap BigInt arithmetic to 64 bits. */
const MASK_64 = 0xffffffffffffffffn;

/** Odd 64-bit Weyl sequence increment derived from the golden ratio: floor((sqrt(5) - 1) / 2 * 2^64). */
const GOLDEN_GAMMA = 0x9e3779b97f4a7c15n;

/** First Stafford Variant 13 64-bit mixing multiplier. */
const MIX_MULT_1 = 0xbf58476d1ce4e5b9n;

/** Second Stafford Variant 13 64-bit mixing multiplier. */
const MIX_MULT_2 = 0x94d049bb133111ebn;

/** 2^53 (9007199254740992), matching the exact 53-bit significand precision of an IEEE-754 double. */
const FLOAT_53_DIVISOR = Number(1n << 53n);

/**
 * Coerces a Seed (bigint, number, or numeric string) into an unsigned 64-bit bigint.
 */
export function normalizeSeed(seed: Seed): bigint {
  const big = typeof seed === "bigint" ? seed : BigInt(seed);
  return big & MASK_64;
}

/**
 * Creates a deterministic 64-bit pseudo-random number generator (SplitMix64)
 * seeded with a 64-bit integer.
 */
export function createSeededRandom(seed: Seed): () => number {
  let state = normalizeSeed(seed);

  return () => {
    state = (state + GOLDEN_GAMMA) & MASK_64;
    let z = ((state ^ (state >> 30n)) * MIX_MULT_1) & MASK_64;
    z = ((z ^ (z >> 27n)) * MIX_MULT_2) & MASK_64;
    z = (z ^ (z >> 31n)) & MASK_64;
    return Number(z >> 11n) / FLOAT_53_DIVISOR;
  };
}

/**
 * Generates a random positive 64-bit integer seed in [1, 2^64 - 1]
 * using the Web Crypto API.
 */
export function generateSeed(): bigint {
  const array = new BigUint64Array(1);
  globalThis.crypto.getRandomValues(array);
  const value = array[0] ?? 1n;
  return value === 0n ? 1n : value;
}

/**
 * Parses a positive 64-bit integer `seed` parameter from a URL query string.
 * Returns null if absent or outside [1, 2^64 - 1].
 */
export function parseSeedFromSearch(search: string): bigint | null {
  const params = new URLSearchParams(search);
  const raw = params.get("seed");
  if (!raw || !/^\d+$/.test(raw.trim())) {
    return null;
  }
  const parsed = BigInt(raw.trim());
  return parsed > 0n && parsed <= MASK_64 ? parsed : null;
}

/**
 * Builds a shareable URL containing the `seed` query parameter.
 */
export function buildShareUrl(
  baseHref: string,
  seed: Seed | null | undefined,
): string {
  const url = new URL(baseHref);
  if (seed !== null && seed !== undefined) {
    url.searchParams.set("seed", String(seed));
  } else {
    url.searchParams.delete("seed");
  }
  return url.toString();
}

/**
 * Returns a new array shuffled deterministically using Fisher-Yates
 * and the 64-bit SplitMix64 PRNG. Does not mutate the input array.
 */
export function shuffle<T>(items: readonly T[], seed: Seed): T[] {
  const result = [...items];
  const random = createSeededRandom(seed);
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const tmp = result[i]!;
    result[i] = result[j]!;
    result[j] = tmp;
  }
  return result;
}

/**
 * Creates a standard unshuffled 52-card playing deck.
 */
export function createPlayingDeck(): Card[] {
  const deck: Card[] = [];
  CARD_SUITS.forEach((suit) => {
    CARD_RANKS.forEach((rank) => deck.push(new Card(rank, suit)));
  });
  return deck;
}
