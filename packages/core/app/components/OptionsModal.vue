<script setup lang="ts">
defineOptions({
  name: "OptionsModal",
});
</script>

<template>
  <BaseModal>
    <template #activator-text>
      <slot name="activator-text">Options</slot>
    </template>
    <form method="dialog">
      <h1>Options</h1>
      <p>Options save automatically</p>
      <div class="options-content">
        <slot />
      </div>
      <div>
        <button>Close Options</button>
      </div>
    </form>
  </BaseModal>
</template>

<style scoped>
.options-content :deep(.option-row) {
  margin-bottom: 0.75rem;
}
</style>
