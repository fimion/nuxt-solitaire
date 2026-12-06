<script setup lang="ts">
defineOptions({
  name: "CardHolder",
});
</script>

<template>
  <button class="card-holder" aria-label="Empty Stack" v-bind="$attrs">
    <slot>
      <BaseSvg>
        <circle cx="50" cy="75" r="25" />
      </BaseSvg>
    </slot>
  </button>
</template>

<style scoped>
.card-holder {
  font-size: 2.5rem;
  border: var(--color-white) solid 3px;
  border-radius: 0.5rem;
  width: 100%;
  max-width: var(--card-max-width);
  max-height: var(--card-height);
  aspect-ratio: 2 / 3;
  height: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  cursor: pointer;
  background-color: transparent;
  opacity: 0.5;
  padding: 0;
  margin: 0;
}

.card-holder:disabled {
  cursor: default;
}

circle {
  stroke: var(--color-white);
  stroke-width: 3;
}
</style>
