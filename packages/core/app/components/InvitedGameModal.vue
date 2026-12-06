<script setup lang="ts">
import type { Seed } from "../utils/shuffle";

defineOptions({
  name: "InvitedGameModal",
});

interface Props {
  seed: Seed;
  summary?: string;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  accept: [];
  decline: [];
}>();
</script>

<template>
  <BaseModal default-open @close="emit('decline')">
    <template #activator>
      <span><!-- Intentionally left blank --></span>
    </template>
    <form method="dialog">
      <h1>Start Seeded Game</h1>
      <p>
        You've been invited to play game {{ props.seed }}. Would you like to
        start a new game with that seed?
      </p>
      <p v-if="props.summary">Settings: {{ props.summary }}</p>
      <NewGameButton :seed="props.seed" @confirm="emit('accept')">
        Start New Game
      </NewGameButton>
      <button @click="emit('decline')">Do Not Start a New Game</button>
    </form>
  </BaseModal>
</template>
