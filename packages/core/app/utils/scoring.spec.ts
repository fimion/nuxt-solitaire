import { describe, expect, it } from "vitest";
import {
  createScoreStoreOptions,
  formatCurrencyScore,
} from "./scoring";

describe("core multi-mode scoring engine", () => {
  it("supports None, Classic, and Vegas modes with clamping, currency formatting, and per-mode bestScores", () => {
    const options = createScoreStoreOptions<"none" | "classic" | "vegas">({
      defaultMode: "classic",
      modes: {
        none: { initialScore: 0, minScore: 0, showScore: false },
        classic: { initialScore: 0, minScore: 0, showScore: true },
        vegas: {
          initialScore: -52,
          minScore: null,
          showScore: true,
          format: formatCurrencyScore,
        },
      },
    });
    const state = options.state();

    expect(options.persist).toBe(true);
    expect(state.mode).toBe("classic");
    expect(options.getters.showScore(state)).toBe(true);
    expect(options.getters.formattedScore(state)).toBe("0");
    expect(options.getters.bestScore(state)).toBeNull();

    // Penalty at floor clamps to 0 and returns actual appliedDelta = 0
    const clampedDelta = options.actions.applyDelta.call(state, -20);
    expect(clampedDelta).toBe(0);
    expect(state.score).toBe(0);
    expect(state.moves).toBe(1);

    // Reverting clampedDelta does NOT grant free points
    options.actions.revertDelta.call(state, clampedDelta);
    expect(state.score).toBe(0);
    expect(state.moves).toBe(0);

    // Classic positive delta updates classic bestScore
    options.actions.applyDelta.call(state, 10);
    expect(state.score).toBe(10);
    expect(options.getters.bestScore(state)).toBe(10);

    // Switch to Vegas: starts at -52 ("-$52"), separate bestScore
    options.actions.setMode.call(state, "vegas");
    expect(state.score).toBe(-52);
    expect(state.moves).toBe(0);
    expect(options.getters.formattedScore(state)).toBe("-$52");
    expect(options.getters.bestScore(state)).toBeNull();

    const vegasGain = options.actions.applyDelta.call(state, 5);
    expect(vegasGain).toBe(5);
    expect(state.score).toBe(-47);
    expect(options.getters.formattedScore(state)).toBe("-$47");
    expect(options.getters.formattedBestScore(state)).toBe("-$47");

    // Undo in Vegas restores -$52
    options.actions.revertDelta.call(state, vegasGain);
    expect(state.score).toBe(-52);
    expect(state.moves).toBe(0);

    // Switch to None: hides score, still counts moves
    options.actions.setMode.call(state, "none");
    expect(options.getters.showScore(state)).toBe(false);
    expect(options.actions.applyDelta.call(state, 10)).toBe(0);
    expect(state.moves).toBe(1);
    expect(state.score).toBe(0);
    options.actions.revertDelta.call(state, 0);
    expect(state.moves).toBe(0);

    // Switching back to Classic preserves Classic bestScore
    options.actions.setMode.call(state, "classic");
    expect(options.getters.bestScore(state)).toBe(10);
  });

  it("supports custom initialScore (e.g. Spider starting at 500) and per-game isolation", () => {
    const spiderOpts = createScoreStoreOptions<"classic">({
      defaultMode: "classic",
      modes: {
        classic: { initialScore: 500, minScore: 0 },
      },
    });
    const spiderState = spiderOpts.state();

    spiderOpts.actions.applyDelta.call(spiderState, -1);
    spiderOpts.actions.applyDelta.call(spiderState, 100, { countMove: false });

    expect(spiderState.score).toBe(599);
    expect(spiderState.moves).toBe(1);
    expect(spiderOpts.getters.bestScore(spiderState)).toBe(599);
  });
});
