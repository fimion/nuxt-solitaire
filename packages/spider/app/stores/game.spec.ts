import { beforeEach, describe, expect, it } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { EmptyCard } from "#layers/core/app/utils/card";
import { CARD_RANKS } from "#layers/core/app/utils/constants";
import { createSpiderCard, type SpiderCard } from "../utils/deck";
import { SpiderPlayStackAction } from "../utils/actions";
import { SpiderPlaySelection } from "../utils/selections";
import { useSpiderDeckStore } from "./deck";
import { useSpiderFinalStore } from "./final";
import { useSpiderGameStore } from "./game";
import { useSpiderHistoryStore } from "./history";
import { useSpiderPlayStore } from "./play";
import { useSpiderScoreStore } from "./score";

function makeCard(
  rank: SpiderCard["rank"],
  suit: SpiderCard["suit"],
  copyIndex: number,
  faceUp = true,
): SpiderCard {
  const c = createSpiderCard(rank, suit, copyIndex);
  c.faceUp = faceUp;
  return c;
}

describe("Spider Solitaire stores, rules, scoring, and full compound undo", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it("deals 54 cards across 10 columns (4x6 + 6x5) leaving 50 cards (5 deals) in stock", async () => {
    const gameStore = useSpiderGameStore();
    const deckStore = useSpiderDeckStore();
    const playStore = useSpiderPlayStore();
    const scoreStore = useSpiderScoreStore();

    await gameStore.newGame(424242n);

    expect(playStore.ready).toBe(true);
    expect(playStore.stacks).toHaveLength(10);
    expect(playStore.stacks.map((s) => s.length)).toEqual([
      6, 6, 6, 6, 5, 5, 5, 5, 5, 5,
    ]);
    // Only the top card in each column starts face-up
    playStore.stacks.forEach((stack) => {
      stack.slice(0, -1).forEach((c) => expect(c.faceUp).toBe(false));
      expect(stack[stack.length - 1]!.faceUp).toBe(true);
    });
    expect(deckStore.cards).toHaveLength(50);
    expect(deckStore.dealsRemaining).toBe(5);
    expect(scoreStore.score).toBe(500);
    expect(scoreStore.moves).toBe(0);
  });

  it("enforces strict empty-column stock deal by default and allows dealing when relaxed toggle is enabled", async () => {
    const gameStore = useSpiderGameStore();
    const deckStore = useSpiderDeckStore();
    const playStore = useSpiderPlayStore();

    await gameStore.newGame(12345n);
    playStore.stacks[0] = [];

    // Strict mode blocks deal
    expect(deckStore.allowEmptyColumnDeal).toBe(false);
    expect(gameStore.dealFromStock()).toBe(false);
    expect(gameStore.dealBlockedMessage).toBeTruthy();
    expect(deckStore.cards).toHaveLength(50);

    // Enable relaxed mode -> deal succeeds
    gameStore.setAllowEmptyColumnDeal(true);
    expect(gameStore.dealFromStock()).toBe(true);
    expect(gameStore.dealBlockedMessage).toBeNull();
    expect(deckStore.cards).toHaveLength(40);
    expect(playStore.stacks[0]).toHaveLength(1);

    // Undo restores all 10 dealt cards face-down back to stock
    await gameStore.undo();
    expect(deckStore.cards).toHaveLength(50);
    expect(playStore.stacks[0]).toHaveLength(0);
    expect(deckStore.cards.every((c) => !c.faceUp)).toBe(true);
  });

  it("auto-clears a completed K->A run on move (+100 score) and reverses move + clear + flip in one undo", async () => {
    const gameStore = useSpiderGameStore();
    const playStore = useSpiderPlayStore();
    const finalStore = useSpiderFinalStore();
    const scoreStore = useSpiderScoreStore();
    const historyStore = useSpiderHistoryStore();

    // Build K..2 of Spades on stack 0 (above a hidden 4H), and A of Spades on stack 1 (above a hidden 9S)
    const hiddenUnderRun = makeCard("4", "H", 0, false);
    const kThroughTwo = [...CARD_RANKS]
      .reverse()
      .slice(0, 12)
      .map((r) => makeCard(r, "S", 0, true));
    const hiddenUnderAce = makeCard("9", "S", 1, false);
    const aceSpades = makeCard("A", "S", 0, true);

    playStore.stacks[0] = [hiddenUnderRun, ...kThroughTwo];
    playStore.stacks[1] = [hiddenUnderAce, aceSpades];
    scoreStore.reset(); // starts at 500

    // Move AS onto 2S -> completes K..A, clears to foundation, flips both hidden cards!
    gameStore.selectCards(new SpiderPlaySelection(1, [aceSpades]));
    await gameStore.moveCards(
      new SpiderPlayStackAction(0, kThroughTwo[kThroughTwo.length - 1]!),
    );

    expect(finalStore.completedCount).toBe(1);
    expect(playStore.stacks[0]?.map((c) => ({ uid: c.uid, faceUp: c.faceUp }))).toEqual([
      { uid: hiddenUnderRun.uid, faceUp: true },
    ]);
    expect(playStore.stacks[1]?.map((c) => ({ uid: c.uid, faceUp: c.faceUp }))).toEqual([
      { uid: hiddenUnderAce.uid, faceUp: true },
    ]);
    // 500 - 1 (move) + 100 (completed run) = 599
    expect(scoreStore.score).toBe(599);
    expect(scoreStore.moves).toBe(1);
    expect(historyStore.undoCount).toBe(1);

    // Simulate reload persistence of compound history entry
    historyStore.entries = JSON.parse(JSON.stringify(historyStore.entries));

    // Single undo reverses BOTH the auto-cleared run (including unflipping 4H) AND the move (unflipping 9S)
    await gameStore.undo();
    expect(finalStore.completedCount).toBe(0);
    expect(playStore.stacks[0]).toHaveLength(13);
    expect(playStore.stacks[0]?.[0]?.faceUp).toBe(false);
    expect(playStore.stacks[1]?.map((c) => ({ uid: c.uid, faceUp: c.faceUp }))).toEqual([
      { uid: hiddenUnderAce.uid, faceUp: false },
      { uid: aceSpades.uid, faceUp: true },
    ]);
    expect(scoreStore.score).toBe(500);
    expect(scoreStore.moves).toBe(0);
  });

  it("allows moving any valid same-suit run onto an empty column and supports None scoring mode", async () => {
    const gameStore = useSpiderGameStore();
    const playStore = useSpiderPlayStore();
    const scoreStore = useSpiderScoreStore();

    await gameStore.setScoringMode("none");
    expect(scoreStore.showScore).toBe(false);

    const sevenS = makeCard("7", "S", 0, true);
    const sixS = makeCard("6", "S", 0, true);
    playStore.stacks[0] = [sevenS, sixS];
    playStore.stacks[1] = [];

    gameStore.selectCards(new SpiderPlaySelection(0, [sevenS, sixS]));
    await gameStore.moveCards(new SpiderPlayStackAction(1, new EmptyCard()));

    expect(playStore.stacks[0]).toHaveLength(0);
    expect(playStore.stacks[1]?.map((c) => c.uid)).toEqual([
      sevenS.uid,
      sixS.uid,
    ]);
    expect(scoreStore.moves).toBe(1);
  });
});
