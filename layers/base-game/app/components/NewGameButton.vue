<script setup lang="ts">
import type { Seed } from "../utils/shuffle";

defineOptions({
  name: "NewGameButton",
});

interface Props {
  seed?: Seed;
}

const props = defineProps<Props>();
const emit = defineEmits<{
  confirm: [seed?: Seed];
}>();

function startGame() {
  emit("confirm", props.seed);
}
</script>

<template>
  <button @click="startGame">
    <slot>Start a New Game</slot>
  </button>
</template>
