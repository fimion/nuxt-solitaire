<script setup lang="ts">
import { computed, ref, watch } from "vue";
import {
  buildShareUrl,
  parseSeedFromSearch,
  type Seed,
} from "#layers/core/app/utils/shuffle";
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

const currentSeed = computed(() => deckStore.seed ?? undefined);
const shareUrl = computed(() =>
  buildShareUrl(
    globalThis.location?.href ?? "http://localhost/",
    deckStore.seed,
  ),
);
const copied = ref(false);

async function copyShareLink() {
  await globalThis.navigator?.clipboard?.writeText(shareUrl.value);
  copied.value = true;
}

function resetCopied() {
  copied.value = false;
}

const invitedSeed = ref<bigint | null>(
  parseSeedFromSearch(globalThis.location?.search ?? ""),
);

function clearSeedFromUrl() {
  if (!globalThis.location || !globalThis.history?.replaceState) return;
  const url = new URL(globalThis.location.href);
  if (url.searchParams.has("seed")) {
    url.searchParams.delete("seed");
    globalThis.history.replaceState({}, "", url);
  }
}

function startNewGame(seed?: Seed) {
  gameStore.newGame(seed);
}

function startInvitedGame(seed?: Seed) {
  clearSeedFromUrl();
  gameStore.newGame(seed);
}

function undoLastMove() {
  gameStore.undo();
}

const cardsDrawn = ref(deckStore.cardsDrawn);
const scoringMode = ref<KlondikeScoringMode>(scoreStore.mode);

watch(
  () => deckStore.cardsDrawn,
  (value) => {
    cardsDrawn.value = value;
  },
);

watch(
  () => scoreStore.mode,
  (value) => {
    scoringMode.value = value;
  },
);

watch(cardsDrawn, (value, oldValue) => {
  if (value !== deckStore.cardsDrawn) {
    const newName = value === 1 ? "one card" : "three cards";
    const oldName = oldValue === 1 ? "one card" : "three cards";
    const confirmed = globalThis.confirm(
      `Changing from dealing ${oldName} to ${newName} will deal a new game. Are you sure?`,
    );
    if (confirmed) {
      gameStore.setCardsDrawn(value);
    } else {
      cardsDrawn.value = deckStore.cardsDrawn;
    }
  }
});

const SCORING_MODE_LABELS: Record<KlondikeScoringMode, string> = {
  none: "None",
  classic: "Classic",
  vegas: "Vegas",
};

watch(scoringMode, (value, oldValue) => {
  if (value !== scoreStore.mode) {
    const confirmed = globalThis.confirm(
      `Changing scoring from ${SCORING_MODE_LABELS[oldValue]} to ${SCORING_MODE_LABELS[value]} will deal a new game. Are you sure?`,
    );
    if (confirmed) {
      gameStore.setScoringMode(value);
    } else {
      scoringMode.value = scoreStore.mode;
    }
  }
});
</script>

<template>
  <div class="klondike-header-inner">
    <div class="buttons">
      <BaseModal>
        <template #activator-text>New</template>
        <form method="dialog">
          <h1>Start A New Game</h1>
          <p>Are you sure you want to start a new game?</p>
          <NewGameButton @confirm="startNewGame" />
          <button>Do Not Start a New Game</button>
        </form>
      </BaseModal>

      <BaseModal>
        <template #activator-text>Replay</template>
        <form method="dialog">
          <h1>Replay Current Game</h1>
          <p>Are you sure you want to restart the current game?</p>
          <NewGameButton :seed="currentSeed" @confirm="startNewGame">
            Replay Game
          </NewGameButton>
          <button>Do Not Replay Game</button>
        </form>
      </BaseModal>

      <BaseModal @close="resetCopied">
        <template #activator-text>Share</template>
        <form method="dialog">
          <h1>Share Current Game</h1>
          <p>Share this link to play game {{ currentSeed }}:</p>
          <p>
            <input
              type="text"
              readonly
              :value="shareUrl"
              aria-label="Shareable game link"
              class="share-url-input"
            />
          </p>
          <button type="button" @click="copyShareLink">
            {{ copied ? "Copied!" : "Copy Link" }}
          </button>
          <button>Close</button>
        </form>
      </BaseModal>

      <BaseModal>
        <template #activator-text>Options</template>
        <form method="dialog">
          <h1>Options</h1>
          <p>Options save automatically</p>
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
          <div>
            <button>Close Options</button>
          </div>
        </form>
      </BaseModal>

      <UndoButton :disabled="!historyStore.canUndo" @undo="undoLastMove" />

      <BaseModal
        v-if="invitedSeed !== null"
        default-open
        @close="clearSeedFromUrl"
      >
        <template #activator>
          <span><!-- Intentionally left blank --></span>
        </template>
        <form method="dialog">
          <h1>Start Seeded Game</h1>
          <p>
            You've been invited to play game {{ invitedSeed }}. Would you like
            to start a new game with that seed?
          </p>
          <NewGameButton :seed="invitedSeed" @confirm="startInvitedGame">
            Start New Game
          </NewGameButton>
          <button @click="clearSeedFromUrl">Do Not Start a New Game</button>
        </form>
      </BaseModal>
    </div>
    <ScoreDisplay
      :show-score="scoreStore.showScore"
      :score="scoreStore.score"
      :formatted-score="scoreStore.formattedScore"
      :moves="scoreStore.moves"
      :best-score="scoreStore.bestScore"
      :formatted-best-score="scoreStore.formattedBestScore"
    />
  </div>
</template>

<style scoped>
.klondike-header-inner {
  display: flex;
  flex-flow: row nowrap;
  color: var(--color-white);
  justify-content: flex-start;
  align-items: center;
  padding: 5px 10px;
  max-width: 780px;
  width: 100%;
  box-sizing: border-box;
}

.share-url-input {
  width: 100%;
  box-sizing: border-box;
  padding: 5px;
}

.option-row {
  margin-bottom: 0.75rem;
}
</style>
