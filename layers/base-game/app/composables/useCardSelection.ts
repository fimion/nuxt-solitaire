import type { Card } from "../utils/card";
import type { BaseSelection } from "../utils/selections";
import type { SolitaireGameMeta } from "../app.config";

/**
 * Returns true if `card` is included in `selection`.
 */
export function isCardInSelection(
  card: Card | null | undefined,
  selection: BaseSelection | null | undefined,
): boolean {
  if (!card || !selection) {
    return false;
  }
  return selection.cards.some((c) => c.card === card.card);
}

/**
 * Returns the list of solitaire games registered by all enabled Nuxt game layers.
 */
export function useSolitaireGames() {
  const appConfig = useAppConfig();
  return computed<SolitaireGameMeta[]>(() => {
    const games = (appConfig.solitaireGames ?? {}) as Record<
      string,
      SolitaireGameMeta
    >;
    return Object.values(games).sort((a, b) => a.name.localeCompare(b.name));
  });
}
