<script setup lang="ts">
import {useId} from "vue";
import type {Seed} from "../utils/shuffle";

defineOptions({
  name: "GameHeaderArea",
});

interface Props {
  seed?: Seed;
  shareUrl: string;
  canUndo: boolean;
  invitedSeed?: Seed | null;
  invitedSummary?: string;
  showScore?: boolean;
  score: number;
  formattedScore?: string;
  moves?: number;
  bestScore?: number | null;
  formattedBestScore?: string | null;
  maxWidth?: string;
}

const props = withDefaults(defineProps<Props>(), {
  seed: undefined,
  invitedSeed: null,
  invitedSummary: undefined,
  showScore: true,
  formattedScore: undefined,
  moves: undefined,
  bestScore: undefined,
  formattedBestScore: undefined,
  maxWidth: undefined,
});

const emit = defineEmits<{
  newGame: [seed?: Seed];
  replayGame: [seed?: Seed];
  undo: [];
  acceptInvite: [];
  declineInvite: [];
}>();

const menuId = "game-menu-" + useId();
const anchorName = "--game-menu-anchor-" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
</script>

<template>
  <div
      class="game-header-inner"
      :style="props.maxWidth ? { maxWidth: props.maxWidth } : undefined"
  >
    <div class="buttons">
      <button
          type="button"
          class="menu-button"
          :popovertarget="menuId"
          popovertargetaction="toggle"
          :style="{ anchorName }"
      >
        <span class="sr-only">Game menu</span>
        <svg
            xmlns="http://www.w3.org/2000/svg"
            class="hamburger-icon"
            viewBox="0 0 20 20"
            width="18"
            height="18"
            aria-hidden="true"
        >
          <line x1="3" y1="5" x2="17" y2="5"/>
          <line x1="3" y1="10" x2="17" y2="10"/>
          <line x1="3" y1="15" x2="17" y2="15"/>
        </svg>
        <span class="sr-only">Game Menu</span>
      </button>

      <div
          :id="menuId"
          popover="auto"
          class="game-menu-popover"
          :style="{ positionAnchor: anchorName }"
      >
        <slot name="before-new"/>
        <NewGameModal @confirm="emit('newGame')"/>
        <slot name="after-new"/>
        <ReplayGameModal
            :seed="props.seed"
            @confirm="(s) => emit('replayGame', s)"
        />
        <slot name="after-replay"/>
        <ShareGameModal :seed="props.seed" :share-url="props.shareUrl"/>
        <slot name="after-share"/>
        <OptionsModal>
          <slot name="options"/>
        </OptionsModal>
        <slot name="after-options"/>
      </div>
      <slot name="before-undo"/>
      <UndoButton :disabled="!props.canUndo" @undo="emit('undo')"/>
      <slot name="after-undo"/>

    </div>
    <InvitedGameModal
        v-if="props.invitedSeed !== null && props.invitedSeed !== undefined"
        :seed="props.invitedSeed"
        :summary="props.invitedSummary"
        @accept="emit('acceptInvite')"
        @decline="emit('declineInvite')"
    />
    <ScoreDisplay
        :show-score="props.showScore"
        :score="props.score"
        :formatted-score="props.formattedScore"
        :moves="props.moves"
        :best-score="props.bestScore"
        :formatted-best-score="props.formattedBestScore"
    />
  </div>
</template>

<style scoped>
.game-header-inner {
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

.buttons {
  display: flex;
  flex-flow: row nowrap;
  align-items: stretch;
}

.menu-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 2rem;
  box-sizing: border-box;
  padding: 5px 8px;
  margin-right: 5px;
  background-color: var(--color-btn);
  border-color: var(--color-btn-border);
  cursor: pointer;
}

.hamburger-icon {
  display: block;
  stroke: var(--color-black);
  stroke-width: 2;
  stroke-linecap: round;
}

.game-menu-popover {
  padding: 0.5rem;
  border: 1px solid var(--color-btn-border);
  border-radius: 8px;
  background-color: var(--color-white);
  box-shadow: var(--box-height-3);
  min-width: 140px;
}

.game-menu-popover:popover-open {
  display: flex;
  flex-flow: column nowrap;
  gap: 0.35rem;
}

@supports (position-area: bottom span-right) {
  .game-menu-popover {
    margin: 4px 0 0;
    inset: auto;
    position-area: bottom span-right;
  }
}

.game-menu-popover :deep(> button) {
  width: 100%;
  margin-right: 0;
  text-align: left;
  cursor: pointer;
}
</style>
