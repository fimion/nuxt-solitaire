import { defineStore } from "pinia";
import {
  createScoreStoreOptions,
  type ScoreRuleTable,
} from "#layers/core/app/utils/scoring";

export type SpiderScoringMode = "none" | "classic";

export const SPIDER_CLASSIC_SCORE_RULES = {
  move: -1,
  completeRun: 100,
} as const satisfies ScoreRuleTable;

export const useSpiderScoreStore = defineStore(
  "spider-score",
  createScoreStoreOptions<SpiderScoringMode>({
    defaultMode: "classic",
    modes: {
      none: {
        initialScore: 0,
        minScore: 0,
        showScore: false,
      },
      classic: {
        initialScore: 500,
        minScore: 0,
        showScore: true,
      },
    },
  }),
);
