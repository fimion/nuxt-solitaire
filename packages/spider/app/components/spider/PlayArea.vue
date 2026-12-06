<script setup lang="ts">
import { computed } from "vue";
import { useSpiderPlayStore } from "../../stores/play";

const playStore = useSpiderPlayStore();
const stacks = computed(() => playStore.stacks);
</script>

<template>
  <div class="spider-play-grid">
    <SpiderPlayStack
      v-for="(_val, i) in stacks"
      :key="'spider-play-stack-' + i"
      :stack="i"
    />
  </div>
</template>

<style scoped>
.spider-play-grid {
  display: grid;
  grid-template-columns: repeat(10, 1fr);
  grid-column-gap: var(--grid-gap);
  grid-template-rows: 1fr;
  align-items: start;
}
</style>
