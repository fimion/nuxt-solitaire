import {
  computed,
  ref,
  shallowRef,
  toValue,
  type MaybeRefOrGetter,
} from "vue";
import {
  buildShareUrl,
  clearShareParamsFromUrl,
  parseShareInvite,
  type Seed,
  type ShareInvite,
  type ShareOptionParsers,
  type ShareOptionValue,
} from "../utils/shuffle";

export interface UseShareGameConfig<
  TOptions extends Record<string, ShareOptionValue>,
> {
  seed: MaybeRefOrGetter<Seed | null | undefined>;
  options: MaybeRefOrGetter<TOptions>;
  parsers: ShareOptionParsers<TOptions>;
  onAcceptInvite: (invite: ShareInvite<TOptions>) => void | Promise<void>;
}

/**
 * Composable that manages shareable seeded URLs (with Base64-encoded game
 * options), clipboard copying, and incoming share-link invitations.
 */
export function useShareGame<
  TOptions extends Record<string, ShareOptionValue>,
>(config: UseShareGameConfig<TOptions>) {
  const optionKeys = Object.keys(config.parsers);

  const currentSeed = computed<Seed | undefined>(
    () => toValue(config.seed) ?? undefined,
  );

  const shareUrl = computed(() =>
    buildShareUrl(toValue(config.seed), toValue(config.options)),
  );

  const copied = ref(false);

  async function copyShareLink() {
    await globalThis.navigator?.clipboard?.writeText(shareUrl.value);
    copied.value = true;
  }

  function resetCopied() {
    copied.value = false;
  }

  const invitedGame = shallowRef<ShareInvite<TOptions> | null>(
    parseShareInvite<TOptions>(
      globalThis.location?.search ?? "",
      config.parsers,
    ),
  );

  function clearInviteFromUrl() {
    clearShareParamsFromUrl(optionKeys);
  }

  function acceptInvite() {
    const invite = invitedGame.value;
    if (!invite) return;
    clearInviteFromUrl();
    config.onAcceptInvite(invite);
  }

  return {
    currentSeed,
    shareUrl,
    copied,
    copyShareLink,
    resetCopied,
    invitedGame,
    clearInviteFromUrl,
    acceptInvite,
  };
}
