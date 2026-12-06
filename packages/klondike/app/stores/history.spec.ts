import { beforeEach, describe, expect, it } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { Card } from "#layers/core/app/utils/card";
import {
  KlondikeCardFlopAction,
  KlondikeDeckResetAction,
  KlondikeFinalStackAction,
  KlondikePlayStackAction,
} from "../utils/actions";
import {
  KlondikeDeckResetSelection,
  KlondikeDeckSelection,
  KlondikeFinalSelection,
  KlondikeFlopSelection,
  KlondikePlaySelection,
} from "../utils/selections";
import { useKlondikeDeckStore } from "./deck";
import { useKlondikeFinalStore } from "./final";
import { useKlondikeFlopStore } from "./flop";
import { useKlondikeGameStore } from "./game";
import { useKlondikeHistoryStore } from "./history";
import { useKlondikePlayStore } from "./play";

function card(suit: "C" | "D" | "H" | "S", rank: Card["rank"], faceUp = true) {
  const c = new Card(rank, suit);
  c.faceUp = faceUp;
  return c;
}

describe("Klondike piece-by-piece undo history", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it("undoes deck-to-flop draws and restores previous flop windows and face-down deck order", async () => {
    const gameStore = useKlondikeGameStore();
    const deckStore = useKlondikeDeckStore();
    const flopStore = useKlondikeFlopStore();
    const historyStore = useKlondikeHistoryStore();

    deckStore.cardsDrawn = 3;
    deckStore.cards = [
      card("C", "A", false),
      card("C", "2", false),
      card("C", "3", false),
      card("C", "4", false),
      card("C", "5", false),
      card("C", "6", false),
    ];

    // Draw #1: 4C, 5C, 6C -> flop becomes [6C, 5C, 4C]
    gameStore.selectCards(new KlondikeDeckSelection(deckStore.nextFlop));
    await gameStore.moveCards(new KlondikeCardFlopAction());

    // Draw #2: AC, 2C, 3C -> flop.cards = [6C, 5C, 4C], flop.flop = [3C, 2C, AC]
    gameStore.selectCards(new KlondikeDeckSelection(deckStore.nextFlop));
    await gameStore.moveCards(new KlondikeCardFlopAction());

    expect(deckStore.cards).toHaveLength(0);
    expect(flopStore.cards.map((c) => c.card)).toEqual(["6C", "5C", "4C"]);
    expect(flopStore.flop.map((c) => c.card)).toEqual(["3C", "2C", "AC"]);
    expect(historyStore.undoCount).toBe(2);

    // Undo draw #2
    await gameStore.undo();
    expect(deckStore.cards.map((c) => ({ card: c.card, faceUp: c.faceUp }))).toEqual([
      { card: "AC", faceUp: false },
      { card: "2C", faceUp: false },
      { card: "3C", faceUp: false },
    ]);
    expect(flopStore.cards).toHaveLength(0);
    expect(flopStore.flop.map((c) => c.card)).toEqual(["6C", "5C", "4C"]);

    // Undo draw #1
    await gameStore.undo();
    expect(deckStore.cards.map((c) => ({ card: c.card, faceUp: c.faceUp }))).toEqual([
      { card: "AC", faceUp: false },
      { card: "2C", faceUp: false },
      { card: "3C", faceUp: false },
      { card: "4C", faceUp: false },
      { card: "5C", faceUp: false },
      { card: "6C", faceUp: false },
    ]);
    expect(flopStore.cards).toHaveLength(0);
    expect(flopStore.flop).toHaveLength(0);
    expect(historyStore.canUndo).toBe(false);
  });

  it("undoes deck reset cleanly and ignores empty deck resets", async () => {
    const gameStore = useKlondikeGameStore();
    const deckStore = useKlondikeDeckStore();
    const flopStore = useKlondikeFlopStore();
    const historyStore = useKlondikeHistoryStore();

    // Clicking empty deck with empty flop should not record a history entry
    gameStore.selectCards(new KlondikeDeckResetSelection(flopStore.getDeck));
    await gameStore.moveCards(new KlondikeDeckResetAction());
    expect(historyStore.canUndo).toBe(false);

    flopStore.cards = [card("H", "2", true)];
    flopStore.flop = [card("H", "3", true), card("H", "4", true)];

    gameStore.selectCards(new KlondikeDeckResetSelection(flopStore.getDeck));
    await gameStore.moveCards(new KlondikeDeckResetAction());

    expect(deckStore.cards.map((c) => c.card)).toEqual(["4H", "3H", "2H"]);
    expect(flopStore.cards).toHaveLength(0);
    expect(flopStore.flop).toHaveLength(0);

    // Simulate reload persistence of history entries
    historyStore.entries = JSON.parse(JSON.stringify(historyStore.entries));

    await gameStore.undo();
    expect(deckStore.cards).toHaveLength(0);
    expect(flopStore.cards.map((c) => ({ card: c.card, faceUp: c.faceUp }))).toEqual([
      { card: "2H", faceUp: true },
    ]);
    expect(flopStore.flop.map((c) => ({ card: c.card, faceUp: c.faceUp }))).toEqual([
      { card: "3H", faceUp: true },
      { card: "4H", faceUp: true },
    ]);
  });

  it("undoes tableau moves and restores auto-flipped face-down cards accurately", async () => {
    const gameStore = useKlondikeGameStore();
    const playStore = useKlondikePlayStore();

    const hidden = card("C", "9", false);
    const redSeven = card("H", "7", true);
    const blackSix = card("S", "6", true);
    const blackEight = card("S", "8", true);

    playStore.stacks[0] = [hidden, redSeven, blackSix];
    playStore.stacks[1] = [blackEight];

    // Move [7H, 6S] onto 8S -> exposes and auto-flips 9C
    gameStore.selectCards(new KlondikePlaySelection(0, [redSeven, blackSix]));
    await gameStore.moveCards(new KlondikePlayStackAction(1, blackEight));

    expect(playStore.stacks[0]?.map((c) => ({ card: c.card, faceUp: c.faceUp }))).toEqual([
      { card: "9C", faceUp: true },
    ]);
    expect(playStore.stacks[1]?.map((c) => c.card)).toEqual(["8S", "7H", "6S"]);

    // Undo should move [7H, 6S] back AND flip 9C back face-down
    await gameStore.undo();
    expect(playStore.stacks[0]?.map((c) => ({ card: c.card, faceUp: c.faceUp }))).toEqual([
      { card: "9C", faceUp: false },
      { card: "7H", faceUp: true },
      { card: "6S", faceUp: true },
    ]);
    expect(playStore.stacks[1]?.map((c) => c.card)).toEqual(["8S"]);
  });

  it("does not unflip a tableau card that was already face-up before the move", async () => {
    const gameStore = useKlondikeGameStore();
    const playStore = useKlondikePlayStore();

    const visibleNine = card("C", "9", true);
    const redSeven = card("H", "7", true);
    const blackEight = card("S", "8", true);

    playStore.stacks[0] = [visibleNine, redSeven];
    playStore.stacks[1] = [blackEight];

    gameStore.selectCards(new KlondikePlaySelection(0, [redSeven]));
    await gameStore.moveCards(new KlondikePlayStackAction(1, blackEight));

    await gameStore.undo();
    expect(playStore.stacks[0]?.map((c) => ({ card: c.card, faceUp: c.faceUp }))).toEqual([
      { card: "9C", faceUp: true },
      { card: "7H", faceUp: true },
    ]);
  });

  it("undoes moves involving flop and final foundation stacks and clears history on newGame", async () => {
    const gameStore = useKlondikeGameStore();
    const flopStore = useKlondikeFlopStore();
    const finalStore = useKlondikeFinalStore();
    const playStore = useKlondikePlayStore();
    const historyStore = useKlondikeHistoryStore();

    const aceSpades = card("S", "A", true);
    const twoHearts = card("H", "2", true);
    flopStore.cards = [twoHearts];
    flopStore.flop = [aceSpades];

    // Move AS from flop.flop to final S
    gameStore.selectCards(new KlondikeFlopSelection(aceSpades));
    await gameStore.moveCards(
      new KlondikeFinalStackAction("S", finalStore.topCard("S")),
    );
    expect(finalStore.stacks.S.map((c) => c.card)).toEqual(["AS"]);
    expect(flopStore.flop).toHaveLength(0);

    // Move 2H from flop.cards (flop.flop is now empty) to play[0] (onto 3S)
    const threeSpades = card("S", "3", true);
    playStore.stacks[0] = [threeSpades];
    gameStore.selectCards(new KlondikeFlopSelection(twoHearts));
    await gameStore.moveCards(new KlondikePlayStackAction(0, threeSpades));
    expect(flopStore.cards).toHaveLength(0);
    expect(playStore.stacks[0]?.map((c) => c.card)).toEqual(["3S", "2H"]);

    // Move AS from final S onto 2H in play[0]
    gameStore.selectCards(new KlondikeFinalSelection("S", aceSpades));
    await gameStore.moveCards(new KlondikePlayStackAction(0, twoHearts));
    expect(finalStore.stacks.S).toHaveLength(0);
    expect(playStore.stacks[0]?.map((c) => c.card)).toEqual(["3S", "2H", "AS"]);

    // Undo final -> play
    await gameStore.undo();
    expect(finalStore.stacks.S.map((c) => c.card)).toEqual(["AS"]);
    expect(playStore.stacks[0]?.map((c) => c.card)).toEqual(["3S", "2H"]);

    // Undo flop.cards -> play
    await gameStore.undo();
    expect(flopStore.cards.map((c) => c.card)).toEqual(["2H"]);
    expect(flopStore.flop).toHaveLength(0);
    expect(playStore.stacks[0]?.map((c) => c.card)).toEqual(["3S"]);

    // Undo flop.flop -> final
    await gameStore.undo();
    expect(finalStore.stacks.S).toHaveLength(0);
    expect(flopStore.flop.map((c) => c.card)).toEqual(["AS"]);
    expect(flopStore.cards.map((c) => c.card)).toEqual(["2H"]);

    // newGame clears history
    historyStore.push({ type: "deck-to-flop", count: 1, previousFlopCount: 0 });
    expect(historyStore.canUndo).toBe(true);
    await gameStore.newGame(12345n);
    expect(historyStore.canUndo).toBe(false);
  });
});
