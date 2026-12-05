<script setup lang="ts">
import { computed, useTemplateRef } from "vue";
import { CARD_SUITS } from "#layers/base-game/app/utils/constants";
import { useKlondikeFinalStore } from "../../stores/final";
import { useKlondikeGameStore } from "../../stores/game";

const finalStore = useKlondikeFinalStore();
const gameStore = useKlondikeGameStore();

const stacks = computed(() => finalStore.suits);

const gameIsWon = computed(() =>
  CARD_SUITS.every((suit) => finalStore.stacks[suit].length === 13),
);

const modalRef = useTemplateRef<{ dialog: HTMLDialogElement | null }>("modal");

function handleWinModalClose(e: string): void {
  if (e !== "start") {
    modalRef.value?.dialog?.showModal();
  }
}

function startNewGame() {
  gameStore.newGame();
}
</script>

<template>
  <div class="klondike-final-grid">
    <KlondikeFinalStack
      v-for="suit in stacks"
      :key="'final-stack-' + suit"
      :suit="suit"
    />
    <Teleport v-if="gameIsWon" to="#portal">
      <WinningConfetti />
      <BaseModal
        ref="modal"
        hide-cancel
        default-open
        @close="handleWinModalClose"
      >
        <template #activator>
          <span><!-- Intentionally left blank --></span>
        </template>
        <div class="win-modal">
          <h1>You win!</h1>
          <form method="dialog">
            <NewGameButton value="start" @confirm="startNewGame" />
          </form>
        </div>
      </BaseModal>
    </Teleport>
  </div>
</template>

<style scoped>
.klondike-final-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  grid-column-gap: var(--grid-gap);
  grid-template-rows: 1fr;
  align-items: start;
  height: 100%;
}

.win-modal {
  text-align: center;
}
</style>
