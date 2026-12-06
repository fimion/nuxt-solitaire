<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import type { FlyingRunAnimation } from "../../stores/game";

const props = defineProps<{
  animation: FlyingRunAnimation;
}>();

const emit = defineEmits<{
  done: [id: number];
}>();

/**
 * Show a staggered cascade of 4 representative cards from the completed run
 * (Ace, 5, 9, and King on top) so the stack feels like it swoops together
 * into the foundation slot.
 */
const cascadeCards = computed(() => {
  const run = props.animation.cards;
  if (run.length <= 4) {
    return [...run].reverse();
  }
  return [run[12]!, run[8]!, run[4]!, run[0]!];
});

const launched = ref(false);
let rafId: number | null = null;
let finishTimer: ReturnType<typeof setTimeout> | null = null;

const STAGGER_MS = 40;
const FLIGHT_MS = 440;

onMounted(() => {
  rafId = globalThis.requestAnimationFrame(() => {
    rafId = globalThis.requestAnimationFrame(() => {
      launched.value = true;
    });
  });

  const totalDuration =
    FLIGHT_MS + (cascadeCards.value.length - 1) * STAGGER_MS + 40;
  finishTimer = setTimeout(() => {
    emit("done", props.animation.id);
  }, totalDuration);
});

onBeforeUnmount(() => {
  if (rafId !== null) {
    globalThis.cancelAnimationFrame(rafId);
  }
  if (finishTimer !== null) {
    clearTimeout(finishTimer);
  }
});

function cardStyle(index: number) {
  const { fromRect, toRect } = props.animation;
  const dx = toRect.left - fromRect.left;
  const dy = toRect.top - fromRect.top;
  const delay = index * STAGGER_MS;

  return {
    left: `${fromRect.left}px`,
    top: `${fromRect.top}px`,
    width: `${fromRect.width}px`,
    height: `${fromRect.height}px`,
    zIndex: 50 + index,
    transitionDelay: `${delay}ms`,
    transform: launched.value
      ? `translate3d(${dx}px, ${dy}px, 0) scale(1)`
      : "translate3d(0, 0, 0) scale(1.06)",
  };
}
</script>

<template>
  <div class="flying-run-layer" aria-hidden="true">
    <div
      v-for="(card, index) in cascadeCards"
      :key="card.uid"
      class="flying-card"
      :style="cardStyle(index)"
    >
      <PlayingCard :card="card" :is-selected="false" disabled />
    </div>
  </div>
</template>

<style scoped>
.flying-run-layer {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 40;
}

.flying-card {
  position: fixed;
  will-change: transform;
  transition: transform 440ms cubic-bezier(0.22, 1, 0.36, 1);
  filter: drop-shadow(0 6px 12px rgba(0, 0, 0, 0.35));
}
</style>
