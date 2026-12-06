<script setup lang="ts">
defineOptions({
  name: "NewGameModal",
});

const emit = defineEmits<{
  confirm: [];
}>();
</script>

<template>
  <BaseModal>
    <template #activator-text>
      <slot name="activator-text">New</slot>
    </template>
    <form method="dialog">
      <h1>Start A New Game</h1>
      <p>Are you sure you want to start a new game?</p>
      <NewGameButton @confirm="emit('confirm')" />
      <button>Do Not Start a New Game</button>
    </form>
  </BaseModal>
</template>
