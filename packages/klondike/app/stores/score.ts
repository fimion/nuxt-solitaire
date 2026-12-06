import { defineStore } from "pinia";
import {
  createScoreStoreOptions,
  formatCurrencyScore,
  type ScoreRuleTable,
} from "#layers/core/app/utils/scoring";

export type KlondikeScoringMode = "none" | "classic" | "vegas";

export const KLONDIKE_CLASSIC_SCORE_RULES = {
  flopToPlay: 5,
  flopToFinal: 10,
  playToFinal: 10,
  turnOverPlayCard: 5,
  finalToPlay: -15,
  deckReset: -20,
} as const satisfies ScoreRuleTable;

export const KLONDIKE_VEGAS_SCORE_RULES = {
  flopToFinal: 5,
  playToFinal: 5,
  finalToPlay: -5,
} as const satisfies ScoreRuleTable;

export const useKlondikeScoreStore = defineStore(
  "klondike-score",
  createScoreStoreOptions<KlondikeScoringMode>({
    defaultMode: "classic",
    modes: {
      none: {
        initialScore: 0,
        minScore: 0,
        showScore: false,
      },
      classic: {
        initialScore: 0,
        minScore: 0,
        showScore: true,
      },
      vegas: {
        initialScore: -52,
        minScore: null,
        showScore: true,
        format: formatCurrencyScore,
      },
    },
  }),
);
