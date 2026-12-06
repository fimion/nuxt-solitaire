<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type { Seed } from "#layers/core/app/utils/shuffle";
import { useConfirmedOption } from "#layers/core/app/composables/useConfirmedOption";
import { useShareGame } from "#layers/core/app/composables/useShareGame";
import type { SpiderSuitCount } from "../../utils/deck";
import { useSpiderDeckStore } from "../../stores/deck";
import { useSpiderGameStore } from "../../stores/game";
import { useSpiderHistoryStore } from "../../stores/history";
import {
  useSpiderScoreStore,
  type SpiderScoringMode,
} from "../../stores/score";

const deckStore = useSpiderDeckStore();
const gameStore = useSpiderGameStore();
const historyStore = useSpiderHistoryStore();
const scoreStore = useSpiderScoreStore();

const SUIT_LABELS: Record<SpiderSuitCount, string> = {
  1: "1-Suit (Easy)",
  2: "2-Suit (Medium)",
  4: "4-Suit (Hard)",
};

const SCORING_MODE_LABELS: Record<SpiderScoringMode, string> = {
  none: "None",
  classic: "Classic",
};

interface SpiderShareOptions extends Record<string, string | number | boolean> {
  suits: SpiderSuitCount;
  scoring: SpiderScoringMode;
  relaxed: boolean;
}

const {
  currentSeed,
  shareUrl,
  invitedGame,
  clearInviteFromUrl,
  acceptInvite,
} = useShareGame<SpiderShareOptions>({
  seed: () => deckStore.seed,
  options: () => ({
    suits: deckStore.suitCount,
    scoring: scoreStore.mode,
    relaxed: deckStore.allowEmptyColumnDeal,
  }),
  parsers: {
    suits: (raw) =>
      raw === "1" ? 1 : raw === "2" ? 2 : raw === "4" ? 4 : undefined,
    scoring: (raw) => (raw === "none" || raw === "classic" ? raw : undefined),
    relaxed: (raw) =>
      raw === "1" || raw === "true"
        ? true
        : raw === "0" || raw === "false"
          ? false
          : undefined,
  },
  onAcceptInvite: ({ seed, options }) => {
    if (options.suits !== undefined) {
      deckStore.suitCount = options.suits;
    }
    if (options.scoring !== undefined) {
      scoreStore.setMode(options.scoring);
    }
    if (options.relaxed !== undefined) {
      deckStore.allowEmptyColumnDeal = options.relaxed;
    }
    gameStore.newGame(seed);
  },
});

const invitedSummary = computed(() => {
  const opts = invitedGame.value?.options;
  if (!opts) return "";
  const parts: string[] = [];
  if (opts.suits !== undefined) {
    parts.push(SUIT_LABELS[opts.suits]);
  }
  if (opts.scoring !== undefined) {
    parts.push(`${SCORING_MODE_LABELS[opts.scoring]} scoring`);
  }
  if (opts.relaxed !== undefined) {
    parts.push(opts.relaxed ? "Relaxed dealing" : "Classic dealing");
  }
  return parts.join(", ");
});

function startNewGame(seed?: Seed) {
  gameStore.newGame(seed);
}

function undoLastMove() {
  gameStore.undo();
}

const suitCount = useConfirmedOption<SpiderSuitCount>({
  source: () => deckStore.suitCount,
  confirmMessage: (next, prev) =>
    `Changing from ${SUIT_LABELS[prev]} to ${SUIT_LABELS[next]} will deal a new game. Are you sure?`,
  onConfirm: (value) => gameStore.setSuitCount(value),
});

const scoringMode = useConfirmedOption<SpiderScoringMode>({
  source: () => scoreStore.mode,
  confirmMessage: (next, prev) =>
    `Changing scoring from ${SCORING_MODE_LABELS[prev]} to ${SCORING_MODE_LABELS[next]} will deal a new game. Are you sure?`,
  onConfirm: (value) => gameStore.setScoringMode(value),
});

const allowEmptyColumnDeal = ref<boolean>(deckStore.allowEmptyColumnDeal);

watch(
  () => deckStore.allowEmptyColumnDeal,
  (value) => {
    allowEmptyColumnDeal.value = value;
  },
);

watch(allowEmptyColumnDeal, (value) => {
  if (value !== deckStore.allowEmptyColumnDeal) {
    gameStore.setAllowEmptyColumnDeal(value);
  }
});
</script>

<template>
  <GameHeaderArea
    :seed="currentSeed"
    :share-url="shareUrl"
    :can-undo="historyStore.canUndo"
    :invited-seed="invitedGame?.seed ?? null"
    :invited-summary="invitedSummary"
    :show-score="scoreStore.showScore"
    :score="scoreStore.score"
    :formatted-score="scoreStore.formattedScore"
    :moves="scoreStore.moves"
    :best-score="scoreStore.bestScore"
    :formatted-best-score="scoreStore.formattedBestScore"
    max-width="1100px"
    @new-game="startNewGame"
    @replay-game="startNewGame"
    @undo="undoLastMove"
    @accept-invite="acceptInvite"
    @decline-invite="clearInviteFromUrl"
  >
    <template #options>
      <div class="option-row">
        <label for="spiderSuitCount">Difficulty (suits): </label>
        <select
          id="spiderSuitCount"
          v-model="suitCount"
          name="spiderSuitCount"
        >
          <option :value="1">1-Suit (Easy)</option>
          <option :value="2">2-Suit (Medium)</option>
          <option :value="4">4-Suit (Hard)</option>
        </select>
      </div>
      <div class="option-row">
        <label for="spiderScoringMode">Scoring mode: </label>
        <select
          id="spiderScoringMode"
          v-model="scoringMode"
          name="spiderScoringMode"
        >
          <option value="none">None</option>
          <option value="classic">Classic</option>
        </select>
      </div>
      <div class="option-row">
        <label for="spiderRelaxedDeal">
          <input
            id="spiderRelaxedDeal"
            v-model="allowEmptyColumnDeal"
            type="checkbox"
            name="spiderRelaxedDeal"
          />
          Allow dealing with empty columns (relaxed)
        </label>
      </div>
    </template>
  </GameHeaderArea>
</template>
