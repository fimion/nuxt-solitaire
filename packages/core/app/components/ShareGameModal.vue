<script setup lang="ts">
import { ref } from "vue";
import type { Seed } from "../utils/shuffle";

defineOptions({
  name: "ShareGameModal",
});

interface Props {
  seed?: Seed;
  shareUrl: string;
}

const props = defineProps<Props>();

const copied = ref(false);

async function copyShareLink() {
  await globalThis.navigator?.clipboard?.writeText(props.shareUrl);
  copied.value = true;
}

function resetCopied() {
  copied.value = false;
}
</script>

<template>
  <BaseModal @close="resetCopied">
    <template #activator-text>
      <slot name="activator-text">Share</slot>
    </template>
    <form method="dialog">
      <h1>Share Current Game</h1>
      <p>Share this link to play game {{ props.seed }}:</p>
      <p>
        <input
          type="text"
          readonly
          :value="props.shareUrl"
          aria-label="Shareable game link"
          class="share-url-input"
        />
      </p>
      <button type="button" @click="copyShareLink">
        {{ copied ? "Copied!" : "Copy Link" }}
      </button>
      <button>Close</button>
    </form>
  </BaseModal>
</template>

<style scoped>
.share-url-input {
  width: 100%;
  box-sizing: border-box;
  padding: 5px;
}
</style>
