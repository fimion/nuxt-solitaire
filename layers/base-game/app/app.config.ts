export interface SolitaireGameMeta {
  id: string;
  name: string;
  route: string;
  description: string;
}

export default defineAppConfig({
  solitaireGames: {} as Record<string, SolitaireGameMeta>,
});
