import { computed } from "vue";
import type { Card } from "#layers/base-game/app/utils/card";
import { isCardInSelection } from "#layers/base-game/app/composables/useCardSelection";
import { useKlondikeGameStore } from "../stores/game";

export function useKlondikeSelection() {
  const gameStore = useKlondikeGameStore();
  const currentSelection = computed(() => gameStore.currentSelection);

  function isSelected(card: Card | null | undefined): boolean {
    return isCardInSelection(card, currentSelection.value);
  }

  return { currentSelection, isSelected };
}
