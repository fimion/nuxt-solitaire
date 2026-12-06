<script setup lang="ts">
import type { Seed } from "../utils/shuffle";

defineOptions({
  name: "ReplayGameModal",
});

interface Props {
  seed?: Seed;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  confirm: [seed?: Seed];
}>();
</script>

<template>
  <BaseModal>
    <template #activator-text>
      <slot name="activator-text">Replay</slot>
    </template>
    <form method="dialog">
      <h1>Replay Current Game</h1>
      <p>Are you sure you want to restart the current game?</p>
      <NewGameButton :seed="props.seed" @confirm="(s) => emit('confirm', s)">
        Replay Game
      </NewGameButton>
      <button>Do Not Replay Game</button>
    </form>
  </BaseModal>
</template>
