import { describe, expect, it } from "vitest";
import { EmptyCard } from "#layers/core/app/utils/card";
import { CARD_RANKS } from "#layers/core/app/utils/constants";
import {
  canPlaceOnSpiderTarget,
  createSpiderCard,
  createSpiderDeck,
  hasCompletedRunAtEnd,
  isValidSpiderRun,
} from "./deck";

describe("Spider Solitaire deck and rule helpers", () => {
  it("builds 104-card decks with unique uids for 1-, 2-, and 4-suit modes", () => {
    const oneSuit = createSpiderDeck(1);
    expect(oneSuit).toHaveLength(104);
    expect(new Set(oneSuit.map((c) => c.uid)).size).toBe(104);
    expect(new Set(oneSuit.map((c) => c.suit))).toEqual(new Set(["S"]));

    const twoSuit = createSpiderDeck(2);
    expect(twoSuit).toHaveLength(104);
    expect(new Set(twoSuit.map((c) => c.uid)).size).toBe(104);
    expect(new Set(twoSuit.map((c) => c.suit))).toEqual(new Set(["S", "H"]));
    expect(twoSuit.filter((c) => c.suit === "S")).toHaveLength(52);
    expect(twoSuit.filter((c) => c.suit === "H")).toHaveLength(52);

    const fourSuit = createSpiderDeck(4);
    expect(fourSuit).toHaveLength(104);
    expect(new Set(fourSuit.map((c) => c.uid)).size).toBe(104);
    expect(new Set(fourSuit.map((c) => c.suit))).toEqual(
      new Set(["S", "H", "C", "D"]),
    );
  });

  it("validates movable same-suit descending runs and any-suit placement targets", () => {
    const nineS = createSpiderCard("9", "S", 0);
    const eightS = createSpiderCard("8", "S", 0);
    const eightH = createSpiderCard("8", "H", 0);
    const sevenS = createSpiderCard("7", "S", 0);
    const tenH = createSpiderCard("10", "H", 0);
    [nineS, eightS, eightH, sevenS, tenH].forEach((c) => {
      c.faceUp = true;
    });

    expect(isValidSpiderRun([nineS, eightS, sevenS])).toBe(true);
    expect(isValidSpiderRun([nineS, eightH, sevenS])).toBe(false);
    expect(isValidSpiderRun([sevenS, eightS])).toBe(false);

    eightS.faceUp = false;
    expect(isValidSpiderRun([nineS, eightS])).toBe(false);

    // Placement ignores suit and allows any card on empty column
    expect(canPlaceOnSpiderTarget(nineS, tenH)).toBe(true);
    expect(canPlaceOnSpiderTarget(nineS, new EmptyCard())).toBe(true);
    expect(canPlaceOnSpiderTarget(tenH, nineS)).toBe(false);
  });

  it("detects a completed face-up K->A same-suit run at the end of a stack", () => {
    const descendingRanks = [...CARD_RANKS].reverse(); // K down to A
    const fullRun = descendingRanks.map((rank) => {
      const c = createSpiderCard(rank, "S", 0);
      c.faceUp = true;
      return c;
    });

    const hiddenPrefix = createSpiderCard("5", "H", 1);
    expect(hasCompletedRunAtEnd([hiddenPrefix, ...fullRun])).toBe(true);

    // Mixed suit breaks completion
    const mixedRun = [...fullRun];
    const wrongAce = createSpiderCard("A", "H", 2);
    wrongAce.faceUp = true;
    mixedRun[mixedRun.length - 1] = wrongAce;
    expect(hasCompletedRunAtEnd(mixedRun)).toBe(false);
  });
});
