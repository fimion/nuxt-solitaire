<script setup lang="ts">
import { useTemplateRef } from "vue";

defineOptions({
  name: "WinModal",
});

interface Props {
  open: boolean;
  title?: string;
}

const props = withDefaults(defineProps<Props>(), {
  title: "You win!",
});

const emit = defineEmits<{
  newGame: [];
}>();

const modalRef = useTemplateRef<{ dialog: HTMLDialogElement | null }>("modal");

function handleWinModalClose(returnValue: string): void {
  if (returnValue !== "start") {
    modalRef.value?.dialog?.showModal();
  }
}

function handleNewGame() {
  emit("newGame");
}
</script>

<template>
  <Teleport v-if="props.open" to="#portal">
    <LazyWinningConfetti />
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
        <h1>{{ props.title }}</h1>
        <slot />
        <form method="dialog">
          <NewGameButton value="start" @confirm="handleNewGame" />
        </form>
      </div>
    </BaseModal>
  </Teleport>
</template>

<style scoped>
.win-modal {
  text-align: center;
}
</style>
