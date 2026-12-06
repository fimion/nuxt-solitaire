import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { createPinia, setActivePinia } from "pinia";
import { encodeShareOptions } from "#layers/core/app/utils/shuffle";
import KlondikeHeaderArea from "./HeaderArea.vue";
import { useKlondikeDeckStore } from "../../stores/deck";
import { useKlondikeFlopStore } from "../../stores/flop";
import { useKlondikeGameStore } from "../../stores/game";
import { useKlondikePlayStore } from "../../stores/play";
import { useKlondikeScoreStore } from "../../stores/score";
import { KlondikeCardFlopAction } from "../../utils/actions";
import { KlondikeDeckSelection } from "../../utils/selections";

describe("KlondikeHeaderArea integration", () => {
  beforeEach(() => {
    localStorage.clear();
    setActivePinia(createPinia());
  });

  afterEach(() => {
    const url = new URL(window.location.href);
    url.searchParams.delete("seed");
    url.searchParams.delete("opts");
    window.history.replaceState({}, "", url);
  });

  it("renders the Replay button and replays the current game seed when confirmed", async () => {
    const wrapper = await mountSuspended(KlondikeHeaderArea);
    const deckStore = useKlondikeDeckStore();
    const playStore = useKlondikePlayStore();

    deckStore.newGame(55555);
    await playStore.initPlayArea();

    const initialDeck = deckStore.cards.map((c) => c.card);
    const initialStacks = playStore.stacks.map((s) => s.map((c) => c.card));

    // Mutate state
    deckStore.popCard();
    playStore.stacks[0] = [];

    const replayActivator = wrapper
      .findAll("button")
      .find((b) => b.text().trim() === "Replay");
    expect(replayActivator).toBeDefined();
    await replayActivator!.trigger("click");

    const replayConfirmBtn = Array.from(
      document.body.querySelectorAll("button"),
    ).find((b) => b.textContent?.trim() === "Replay Game");
    expect(replayConfirmBtn).toBeDefined();
    replayConfirmBtn!.click();

    await vi.waitFor(() => {
      expect(playStore.ready).toBe(true);
    });

    expect(deckStore.seed).toBe(55555n);
    expect(deckStore.cards.map((c) => c.card)).toEqual(initialDeck);
    expect(playStore.stacks.map((s) => s.map((c) => c.card))).toEqual(
      initialStacks,
    );

    wrapper.unmount();
  });

  it("opens the invitation modal when ?seed= and ?opts= are in the URL and applies those options on confirm", async () => {
    const url = new URL(window.location.href);
    url.searchParams.set("seed", "777777");
    url.searchParams.set(
      "opts",
      encodeShareOptions({ draw: 1, scoring: "vegas" })!,
    );
    window.history.replaceState({}, "", url);

    const wrapper = await mountSuspended(KlondikeHeaderArea);
    const deckStore = useKlondikeDeckStore();
    const playStore = useKlondikePlayStore();
    const scoreStore = useKlondikeScoreStore();

    await vi.waitFor(() => {
      expect(document.body.textContent).toContain(
        "You've been invited to play game 777777. Would you like to start a new game with that seed?",
      );
      expect(document.body.textContent).toContain("1-card draw, Vegas scoring");
    });

    const startSeededBtn = Array.from(
      document.body.querySelectorAll("button"),
    ).find((b) => b.textContent?.trim() === "Start New Game");
    expect(startSeededBtn).toBeDefined();
    startSeededBtn!.click();

    await vi.waitFor(() => {
      expect(playStore.ready).toBe(true);
    });

    expect(deckStore.seed).toBe(777777n);
    expect(deckStore.cardsDrawn).toBe(1);
    expect(scoreStore.mode).toBe("vegas");
    expect(new URLSearchParams(window.location.search).has("seed")).toBe(false);
    expect(new URLSearchParams(window.location.search).has("opts")).toBe(false);

    wrapper.unmount();
  });

  it("opens the Share dialog with the current seed link and copies it to the clipboard", async () => {
    const wrapper = await mountSuspended(KlondikeHeaderArea);
    const deckStore = useKlondikeDeckStore();
    deckStore.newGame(314159);

    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: writeTextMock },
      configurable: true,
    });

    const shareActivator = wrapper
      .findAll("button")
      .find((b) => b.text().trim() === "Share");
    expect(shareActivator).toBeDefined();
    await shareActivator!.trigger("click");

    await vi.waitFor(() => {
      const input = document.body.querySelector(
        ".share-url-input",
      ) as HTMLInputElement | null;
      expect(input?.value).toContain("seed=314159");
    });

    const copyBtn = Array.from(document.body.querySelectorAll("button")).find(
      (b) => b.textContent?.trim() === "Copy Link",
    );
    expect(copyBtn).toBeDefined();
    copyBtn!.click();

    await vi.waitFor(() => {
      expect(writeTextMock).toHaveBeenCalledWith(
        expect.stringContaining("seed=314159"),
      );
      expect(copyBtn!.textContent?.trim()).toBe("Copied!");
    });

    wrapper.unmount();
  });

  it("enables the Undo button after a move and undoes via click or Ctrl/Cmd+Z", async () => {
    const wrapper = await mountSuspended(KlondikeHeaderArea);
    const deckStore = useKlondikeDeckStore();
    const flopStore = useKlondikeFlopStore();
    const gameStore = useKlondikeGameStore();

    await gameStore.newGame(98765n);
    const initialDeckCount = deckStore.cards.length;

    const undoBtn = wrapper
      .findAll("button")
      .find((b) => b.text().trim() === "Undo");
    expect(undoBtn).toBeDefined();
    expect(undoBtn!.attributes("disabled")).toBeDefined();

    // Perform two draws
    gameStore.selectCards(new KlondikeDeckSelection(deckStore.nextFlop));
    await gameStore.moveCards(new KlondikeCardFlopAction());
    gameStore.selectCards(new KlondikeDeckSelection(deckStore.nextFlop));
    await gameStore.moveCards(new KlondikeCardFlopAction());

    await vi.waitFor(() => {
      expect(undoBtn!.attributes("disabled")).toBeUndefined();
    });

    // Undo #1 via button click
    await undoBtn!.trigger("click");
    await vi.waitFor(() => {
      expect(deckStore.cards.length).toBe(
        initialDeckCount - deckStore.cardsDrawn,
      );
    });

    // Undo #2 via Ctrl+Z shortcut
    window.dispatchEvent(
      new KeyboardEvent("keydown", { key: "z", ctrlKey: true, bubbles: true }),
    );
    await vi.waitFor(() => {
      expect(deckStore.cards.length).toBe(initialDeckCount);
      expect(flopStore.flop).toHaveLength(0);
      expect(undoBtn!.attributes("disabled")).toBeDefined();
    });

    expect(wrapper.text()).toContain("Score:");
    expect(wrapper.text()).toContain("Moves:");

    // Switching to "none" hides Score while keeping Moves visible
    const scoreStore = useKlondikeScoreStore();
    scoreStore.setMode("none");
    await vi.waitFor(() => {
      expect(wrapper.text()).not.toContain("Score:");
      expect(wrapper.text()).toContain("Moves:");
    });

    // Switching to "vegas" displays currency-formatted score
    scoreStore.setMode("vegas");
    await vi.waitFor(() => {
      expect(wrapper.text()).toContain("Score:");
      expect(wrapper.text()).toContain("-$52");
    });

    wrapper.unmount();
  });

  it("prompts for confirmation when changing scoring mode and deals a new game only if confirmed", async () => {
    const wrapper = await mountSuspended(KlondikeHeaderArea);
    const deckStore = useKlondikeDeckStore();
    const gameStore = useKlondikeGameStore();
    const scoreStore = useKlondikeScoreStore();

    scoreStore.setMode("classic");
    await gameStore.newGame(11111n);
    const initialSeed = deckStore.seed;
    const select = document.body.querySelector(
      "#scoringMode",
    ) as HTMLSelectElement;
    expect(select).not.toBeNull();
    await vi.waitFor(() => {
      expect(select.value).toBe("classic");
    });

    // Cancel confirmation -> keeps mode and current game
    const confirmMock = vi.fn().mockReturnValueOnce(false);
    vi.stubGlobal("confirm", confirmMock);
    select.value = "vegas";
    select.dispatchEvent(new Event("change"));
    await vi.waitFor(() => {
      expect(confirmMock).toHaveBeenCalledWith(
        "Changing scoring from Classic to Vegas will deal a new game. Are you sure?",
      );
    });
    expect(scoreStore.mode).toBe("classic");
    expect(deckStore.seed).toBe(initialSeed);

    // Accept confirmation -> switches mode and deals a new game
    confirmMock.mockReturnValueOnce(true);
    select.value = "vegas";
    select.dispatchEvent(new Event("change"));
    await vi.waitFor(() => {
      expect(scoreStore.mode).toBe("vegas");
      expect(deckStore.seed).not.toBe(initialSeed);
    });

    vi.unstubAllGlobals();
    wrapper.unmount();
  });
});
