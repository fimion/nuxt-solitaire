import { defineStore } from "pinia";
import type { SpiderCard } from "../utils/deck";

export const SPIDER_TOTAL_RUNS = 8;

export const useSpiderFinalStore = defineStore("spider-final", {
  state: () => ({
    completedRuns: [] as SpiderCard[][],
  }),
  getters: {
    completedCount(state): number {
      return state.completedRuns.length;
    },
    isWon(state): boolean {
      return state.completedRuns.length >= SPIDER_TOTAL_RUNS;
    },
  },
  actions: {
    pushRun(run: SpiderCard[]) {
      this.completedRuns.push(run);
    },
    popRun(): SpiderCard[] | undefined {
      return this.completedRuns.pop();
    },
    newGame() {
      this.completedRuns = [];
    },
  },
  persist: true,
});
