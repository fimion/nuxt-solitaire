import { beforeEach, describe, expect, it } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { Card } from "#layers/core/app/utils/card";
import {
  KlondikeFinalStackAction,
  KlondikePlayStackAction,
} from "../utils/actions";
import {
  KlondikeFinalSelection,
  KlondikeFlopSelection,
  KlondikePlaySelection,
} from "../utils/selections";
import { useKlondikeFinalStore } from "./final";
import { useKlondikeFlopStore } from "./flop";
import { useKlondikeGameStore } from "./game";
import { useKlondikePlayStore } from "./play";
import { useKlondikeScoreStore } from "./score";

function card(suit: "C" | "D" | "H" | "S", rank: Card["rank"], faceUp = true) {
  const c = new Card(rank, suit);
  c.faceUp = faceUp;
  return c;
}

describe("Klondike scoring integration with undo", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it("scores Klondike moves accurately and reverses exact points on undo", async () => {
    const gameStore = useKlondikeGameStore();
    const flopStore = useKlondikeFlopStore();
    const finalStore = useKlondikeFinalStore();
    const playStore = useKlondikePlayStore();
    const scoreStore = useKlondikeScoreStore();

    const aceSpades = card("S", "A", true);
    const twoHearts = card("H", "2", true);
    const threeSpades = card("S", "3", true);
    const hiddenNine = card("C", "9", false);
    const redSeven = card("H", "7", true);
    const blackEight = card("S", "8", true);

    flopStore.cards = [twoHearts];
    flopStore.flop = [aceSpades];
    playStore.stacks[0] = [threeSpades];
    playStore.stacks[1] = [hiddenNine, redSeven];
    playStore.stacks[2] = [blackEight];

    // 1. Flop -> Final (+10)
    gameStore.selectCards(new KlondikeFlopSelection(aceSpades));
    await gameStore.moveCards(
      new KlondikeFinalStackAction("S", finalStore.topCard("S")),
    );
    expect(scoreStore.score).toBe(10);
    expect(scoreStore.moves).toBe(1);

    // 2. Flop -> Play (+5) => 15
    gameStore.selectCards(new KlondikeFlopSelection(twoHearts));
    await gameStore.moveCards(new KlondikePlayStackAction(0, threeSpades));
    expect(scoreStore.score).toBe(15);
    expect(scoreStore.moves).toBe(2);

    // 3. Play -> Play exposing face-down card (+5) => 20
    gameStore.selectCards(new KlondikePlaySelection(1, [redSeven]));
    await gameStore.moveCards(new KlondikePlayStackAction(2, blackEight));
    expect(scoreStore.score).toBe(20);
    expect(scoreStore.moves).toBe(3);

    // 4. Final -> Play (-15) => 5
    gameStore.selectCards(new KlondikeFinalSelection("S", aceSpades));
    await gameStore.moveCards(new KlondikePlayStackAction(0, twoHearts));
    expect(scoreStore.score).toBe(5);
    expect(scoreStore.moves).toBe(4);
    expect(scoreStore.bestScore).toBe(20);

    // Undo all 4 moves step by step
    await gameStore.undo();
    expect(scoreStore.score).toBe(20);
    expect(scoreStore.moves).toBe(3);

    await gameStore.undo();
    expect(scoreStore.score).toBe(15);
    expect(scoreStore.moves).toBe(2);

    await gameStore.undo();
    expect(scoreStore.score).toBe(10);
    expect(scoreStore.moves).toBe(1);

    await gameStore.undo();
    expect(scoreStore.score).toBe(0);
    expect(scoreStore.moves).toBe(0);

    // newGame resets score/moves but keeps bestScore
    await gameStore.newGame(42n);
    expect(scoreStore.score).toBe(0);
    expect(scoreStore.moves).toBe(0);
    expect(scoreStore.bestScore).toBe(20);
  });

  it("scores Vegas mode (-$52 buy-in, +$5 to foundation, -$5 off foundation) and None mode (moves only)", async () => {
    const gameStore = useKlondikeGameStore();
    const flopStore = useKlondikeFlopStore();
    const finalStore = useKlondikeFinalStore();
    const playStore = useKlondikePlayStore();
    const scoreStore = useKlondikeScoreStore();

    // Vegas mode
    await gameStore.setScoringMode("vegas");
    expect(scoreStore.score).toBe(-52);
    expect(scoreStore.formattedScore).toBe("-$52");
    expect(scoreStore.showScore).toBe(true);

    const aceSpades = card("S", "A", true);
    const twoHearts = card("H", "2", true);
    const threeSpades = card("S", "3", true);
    flopStore.cards = [twoHearts];
    flopStore.flop = [aceSpades];
    playStore.stacks[0] = [threeSpades];

    // Flop -> Final (+$5 => -$47)
    gameStore.selectCards(new KlondikeFlopSelection(aceSpades));
    await gameStore.moveCards(
      new KlondikeFinalStackAction("S", finalStore.topCard("S")),
    );
    expect(scoreStore.score).toBe(-47);
    expect(scoreStore.formattedScore).toBe("-$47");
    expect(scoreStore.moves).toBe(1);

    // Flop -> Play ($0 in Vegas => stays -$47)
    gameStore.selectCards(new KlondikeFlopSelection(twoHearts));
    await gameStore.moveCards(new KlondikePlayStackAction(0, threeSpades));
    expect(scoreStore.score).toBe(-47);
    expect(scoreStore.moves).toBe(2);

    // Final -> Play (-$5 => -$52)
    gameStore.selectCards(new KlondikeFinalSelection("S", aceSpades));
    await gameStore.moveCards(new KlondikePlayStackAction(0, twoHearts));
    expect(scoreStore.score).toBe(-52);
    expect(scoreStore.moves).toBe(3);

    // Undo Final -> Play restores -$47
    await gameStore.undo();
    expect(scoreStore.score).toBe(-47);
    expect(scoreStore.moves).toBe(2);

    // None mode: hides score, only counts moves
    await gameStore.setScoringMode("none");
    expect(scoreStore.showScore).toBe(false);
    expect(scoreStore.moves).toBe(0);
  });
});
