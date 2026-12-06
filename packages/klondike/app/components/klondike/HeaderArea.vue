<script setup lang="ts">
import { computed } from "vue";
import type { Seed } from "#layers/core/app/utils/shuffle";
import { useConfirmedOption } from "#layers/core/app/composables/useConfirmedOption";
import { useShareGame } from "#layers/core/app/composables/useShareGame";
import { useKlondikeDeckStore } from "../../stores/deck";
import { useKlondikeGameStore } from "../../stores/game";
import { useKlondikeHistoryStore } from "../../stores/history";
import {
  useKlondikeScoreStore,
  type KlondikeScoringMode,
} from "../../stores/score";

const deckStore = useKlondikeDeckStore();
const gameStore = useKlondikeGameStore();
const historyStore = useKlondikeHistoryStore();
const scoreStore = useKlondikeScoreStore();

const SCORING_MODE_LABELS: Record<KlondikeScoringMode, string> = {
  none: "None",
  classic: "Classic",
  vegas: "Vegas",
};

interface KlondikeShareOptions extends Record<string, string | number> {
  draw: 1 | 3;
  scoring: KlondikeScoringMode;
}

const {
  currentSeed,
  shareUrl,
  invitedGame,
  clearInviteFromUrl,
  acceptInvite,
} = useShareGame<KlondikeShareOptions>({
  seed: () => deckStore.seed,
  options: () => ({
    draw: deckStore.cardsDrawn === 1 ? 1 : 3,
    scoring: scoreStore.mode,
  }),
  parsers: {
    draw: (raw) => (raw === "1" ? 1 : raw === "3" ? 3 : undefined),
    scoring: (raw) =>
      raw === "none" || raw === "classic" || raw === "vegas" ? raw : undefined,
  },
  onAcceptInvite: ({ seed, options }) => {
    if (options.draw !== undefined) {
      deckStore.cardsDrawn = options.draw;
    }
    if (options.scoring !== undefined) {
      scoreStore.setMode(options.scoring);
    }
    gameStore.newGame(seed);
  },
});

const invitedSummary = computed(() => {
  const opts = invitedGame.value?.options;
  if (!opts) return "";
  const parts: string[] = [];
  if (opts.draw !== undefined) {
    parts.push(opts.draw === 1 ? "1-card draw" : "3-card draw");
  }
  if (opts.scoring !== undefined) {
    parts.push(`${SCORING_MODE_LABELS[opts.scoring]} scoring`);
  }
  return parts.join(", ");
});

function startNewGame(seed?: Seed) {
  gameStore.newGame(seed);
}

function undoLastMove() {
  gameStore.undo();
}

const cardsDrawn = useConfirmedOption({
  source: () => deckStore.cardsDrawn,
  confirmMessage: (next, prev) => {
    const newName = next === 1 ? "one card" : "three cards";
    const oldName = prev === 1 ? "one card" : "three cards";
    return `Changing from dealing ${oldName} to ${newName} will deal a new game. Are you sure?`;
  },
  onConfirm: (value) => gameStore.setCardsDrawn(value),
});

const scoringMode = useConfirmedOption<KlondikeScoringMode>({
  source: () => scoreStore.mode,
  confirmMessage: (next, prev) =>
    `Changing scoring from ${SCORING_MODE_LABELS[prev]} to ${SCORING_MODE_LABELS[next]} will deal a new game. Are you sure?`,
  onConfirm: (value) => gameStore.setScoringMode(value),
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
    @new-game="startNewGame"
    @replay-game="startNewGame"
    @undo="undoLastMove"
    @accept-invite="acceptInvite"
    @decline-invite="clearInviteFromUrl"
  >
    <template #options>
      <div class="option-row">
        <label for="cardsDrawn">Number of cards drawn at a time: </label>
        <select id="cardsDrawn" v-model="cardsDrawn" name="cardsDrawn">
          <option :value="1">One</option>
          <option :value="3">Three</option>
        </select>
      </div>
      <div class="option-row">
        <label for="scoringMode">Scoring mode: </label>
        <select id="scoringMode" v-model="scoringMode" name="scoringMode">
          <option value="none">None</option>
          <option value="classic">Classic</option>
          <option value="vegas">Vegas</option>
        </select>
      </div>
    </template>
  </GameHeaderArea>
</template>
