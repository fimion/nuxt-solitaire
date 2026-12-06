import { computed } from "vue";
import type { SpiderCard } from "../utils/deck";
import { useSpiderGameStore } from "../stores/game";

export function useSpiderSelection() {
  const gameStore = useSpiderGameStore();
  const currentSelection = computed(() => gameStore.currentSelection);

  function isSelected(card: SpiderCard | null | undefined): boolean {
    if (!card || !currentSelection.value) {
      return false;
    }
    return currentSelection.value.cards.some((c) => c.uid === card.uid);
  }

  return { currentSelection, isSelected };
}
