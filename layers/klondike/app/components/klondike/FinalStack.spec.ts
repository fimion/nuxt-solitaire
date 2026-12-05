import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h } from "vue";
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { setActivePinia, createPinia } from "pinia";
import KlondikeFinalArea from "./FinalArea.vue";
import KlondikePlayArea from "./PlayArea.vue";
import { useKlondikeFinalStore } from "../../stores/final";
import { useKlondikePlayStore } from "../../stores/play";
import { useKlondikeGameStore } from "../../stores/game";

const BoardHarness = defineComponent({
  name: "BoardHarness",
  setup() {
    return () =>
      h("div", { class: "board-harness" }, [
        h("div", { id: "final" }, [h(KlondikeFinalArea)]),
        h("div", { id: "play" }, [h(KlondikePlayArea)]),
      ]);
  },
});

describe("Klondike FinalStack to PlayStack card movement (seed 999)", () => {
  let portalHost: HTMLElement;

  beforeEach(() => {
    portalHost = document.createElement("div");
    portalHost.id = "portal";
    document.body.append(portalHost);
    setActivePinia(createPinia());
  });

  afterEach(() => {
    portalHost.remove();
  });

  it("moves A♠ to the Spades final stack and back onto 2♦ in play stack 3 using seed 999", async () => {
    const wrapper = await mountSuspended(BoardHarness);
    const finalStore = useKlondikeFinalStore();
    const playStore = useKlondikePlayStore();
    const gameStore = useKlondikeGameStore();

    // Deal seed 999 (stack 3 top card: 2♦, stack 6 top card: A♠)
    await gameStore.newGame(999n);

    // 1. Double-click A♠ on play stack 6 to move it to the Spades final stack
    const playAceBtn = await vi.waitFor(() => {
      const btn = wrapper.find('#play button[aria-label="Ace of Spades"]');
      expect(btn.exists()).toBe(true);
      return btn;
    });
    await playAceBtn.trigger("dblclick");

    await vi.waitFor(() => {
      expect(finalStore.stacks.S.map((c) => c.card)).toEqual(["AS"]);
    });

    // 2. Click A♠ on the Spades final stack to select it
    const finalAceBtn = await vi.waitFor(() => {
      const btn = wrapper.find('#final button[aria-label="Ace of Spades"]');
      expect(btn.exists()).toBe(true);
      return btn;
    });
    await finalAceBtn.trigger("click");

    await vi.waitFor(() => {
      expect(gameStore.selectedCard?.card).toBe("AS");
      expect(finalAceBtn.classes()).toContain("selected");
    });

    // 3. Click 2♦ on play stack 3 to move A♠ from the Spades final stack onto 2♦
    const twoOfDiamondsBtn = await vi.waitFor(() => {
      const btn = wrapper.find('#play button[aria-label="Two of Diamonds"]');
      expect(btn.exists()).toBe(true);
      return btn;
    });
    await twoOfDiamondsBtn.trigger("click");

    await vi.waitFor(() => {
      expect(finalStore.stacks.S).toHaveLength(0);
      expect(playStore.stacks[3]?.slice(-2).map((c) => c.card)).toEqual([
        "2D",
        "AS",
      ]);
      expect(gameStore.selectedCard).toBeNull();
    });

    wrapper.unmount();
  });

  it("clears selection and does not move A♠ from the final stack when clicking an invalid play stack card in seed 999", async () => {
    const wrapper = await mountSuspended(BoardHarness);
    const finalStore = useKlondikeFinalStore();
    const playStore = useKlondikePlayStore();
    const gameStore = useKlondikeGameStore();

    await gameStore.newGame(999n);

    // Move A♠ to the Spades final stack
    const playAceBtn = await vi.waitFor(() => {
      const btn = wrapper.find('#play button[aria-label="Ace of Spades"]');
      expect(btn.exists()).toBe(true);
      return btn;
    });
    await playAceBtn.trigger("dblclick");

    const finalAceBtn = await vi.waitFor(() => {
      const btn = wrapper.find('#final button[aria-label="Ace of Spades"]');
      expect(btn.exists()).toBe(true);
      return btn;
    });
    await finalAceBtn.trigger("click");
    expect(gameStore.selectedCard?.card).toBe("AS");

    // Click 9♦ on play stack 0 (invalid target for A♠)
    const nineOfDiamondsBtn = await vi.waitFor(() => {
      const btn = wrapper.find('#play button[aria-label="Nine of Diamonds"]');
      expect(btn.exists()).toBe(true);
      return btn;
    });
    await nineOfDiamondsBtn.trigger("click");

    expect(finalStore.stacks.S.map((c) => c.card)).toEqual(["AS"]);
    expect(playStore.stacks[0]?.map((c) => c.card)).toEqual(["9D"]);
    expect(gameStore.selectedCard).toBeNull();

    wrapper.unmount();
  });
});
