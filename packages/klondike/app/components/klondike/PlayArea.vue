<script setup lang="ts">
import { computed } from "vue";
import { useKlondikePlayStore } from "../../stores/play";

const playStore = useKlondikePlayStore();
const stacks = computed(() => playStore.stacks);
</script>

<template>
  <div class="klondike-play-grid">
    <KlondikePlayStack
      v-for="(_val, i) in stacks"
      :key="'play-stack-' + i"
      :stack="i"
    />
  </div>
</template>

<style scoped>
.klondike-play-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  grid-column-gap: var(--grid-gap);
  grid-template-rows: 1fr;
  align-items: start;
}
</style>
