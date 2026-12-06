<script setup lang="ts">
import { computed, ref, watch } from "vue";
import {
  buildShareUrl,
  parseSeedFromSearch,
  type Seed,
} from "#layers/core/app/utils/shuffle";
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

const suitCount = ref<SpiderSuitCount>(deckStore.suitCount);
const allowEmptyColumnDeal = ref<boolean>(deckStore.allowEmptyColumnDeal);
const scoringMode = ref<SpiderScoringMode>(scoreStore.mode);

watch(
  () => deckStore.suitCount,
  (value) => {
    suitCount.value = value;
  },
);

watch(
  () => deckStore.allowEmptyColumnDeal,
  (value) => {
    allowEmptyColumnDeal.value = value;
  },
);

watch(
  () => scoreStore.mode,
  (value) => {
    scoringMode.value = value;
  },
);

const SUIT_LABELS: Record<SpiderSuitCount, string> = {
  1: "1-Suit (Easy)",
  2: "2-Suit (Medium)",
  4: "4-Suit (Hard)",
};

watch(suitCount, (value, oldValue) => {
  if (value !== deckStore.suitCount) {
    const confirmed = globalThis.confirm(
      `Changing from ${SUIT_LABELS[oldValue]} to ${SUIT_LABELS[value]} will deal a new game. Are you sure?`,
    );
    if (confirmed) {
      gameStore.setSuitCount(value);
    } else {
      suitCount.value = deckStore.suitCount;
    }
  }
});

watch(allowEmptyColumnDeal, (value) => {
  if (value !== deckStore.allowEmptyColumnDeal) {
    gameStore.setAllowEmptyColumnDeal(value);
  }
});

const SCORING_MODE_LABELS: Record<SpiderScoringMode, string> = {
  none: "None",
  classic: "Classic",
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
  <div class="spider-header-inner">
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
.spider-header-inner {
  display: flex;
  flex-flow: row nowrap;
  color: var(--color-white);
  justify-content: flex-start;
  align-items: center;
  padding: 5px 10px;
  max-width: 1100px;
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
