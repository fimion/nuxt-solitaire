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
  name: "KlondikeDndHarness",
  setup() {
    return () =>
      h("div", { class: "board-harness" }, [
        h("div", { id: "final" }, [h(KlondikeFinalArea)]),
        h("div", { id: "play" }, [h(KlondikePlayArea)]),
      ]);
  },
});

function createDataTransfer() {
  const data = new Map<string, string>();
  return {
    effectAllowed: "none",
    dropEffect: "none",
    setData: vi.fn((type: string, value: string) => {
      data.set(type, value);
    }),
    getData: vi.fn((type: string) => data.get(type) ?? ""),
  };
}

describe("Klondike native drag and drop (seed 999)", () => {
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

  it("drags A♠ from play stack 6 to Spades final stack and back onto 2♦ in play stack 3", async () => {
    const wrapper = await mountSuspended(BoardHarness);
    const finalStore = useKlondikeFinalStore();
    const playStore = useKlondikePlayStore();
    const gameStore = useKlondikeGameStore();

    await gameStore.newGame(999n);

    // 1. Drag A♠ from play stack 6 onto the Spades final stack
    const playAceBtn = await vi.waitFor(() => {
      const btn = wrapper.find('#play button[aria-label="Ace of Spades"]');
      expect(btn.exists()).toBe(true);
      return btn;
    });
    expect(playAceBtn.attributes("draggable")).toBe("true");

    const dt1 = createDataTransfer();
    await playAceBtn.trigger("dragstart", { dataTransfer: dt1 });
    expect(gameStore.selectedCard?.card).toBe("AS");
    expect(dt1.setData).toHaveBeenCalledWith("text/plain", "AS");

    const spadesIndex = finalStore.suits.indexOf("S");
    const spadesFinalStack = wrapper.findAll("#final .card-stack")[spadesIndex]!;
    await spadesFinalStack.trigger("dragover", { dataTransfer: dt1 });
    expect(spadesFinalStack.classes()).toContain("drop-target");

    await spadesFinalStack.trigger("drop", { dataTransfer: dt1 });
    await playAceBtn.trigger("dragend");

    await vi.waitFor(() => {
      expect(finalStore.stacks.S.map((c) => c.card)).toEqual(["AS"]);
      expect(gameStore.selectedCard).toBeNull();
    });

    // 2. Drag A♠ from the Spades final stack onto 2♦ in play stack 3
    const finalAceBtn = await vi.waitFor(() => {
      const btn = wrapper.find('#final button[aria-label="Ace of Spades"]');
      expect(btn.exists()).toBe(true);
      return btn;
    });
    expect(finalAceBtn.attributes("draggable")).toBe("true");

    const dt2 = createDataTransfer();
    await finalAceBtn.trigger("dragstart", { dataTransfer: dt2 });
    expect(gameStore.selectedCard?.card).toBe("AS");

    const playStack3 = wrapper.findAll("#play .klondike-play-grid > div")[3]!;
    await playStack3.trigger("dragover", { dataTransfer: dt2 });
    const twoOfDiamonds = playStack3.find(
      'button[aria-label="Two of Diamonds"]',
    );
    expect(playStack3.classes()).not.toContain("drop-target");
    expect(twoOfDiamonds.classes()).toContain("drop-target");

    await playStack3.trigger("drop", { dataTransfer: dt2 });
    await finalAceBtn.trigger("dragend");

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

  it("rejects invalid drops and clears selection on dragend", async () => {
    const wrapper = await mountSuspended(BoardHarness);
    const playStore = useKlondikePlayStore();
    const gameStore = useKlondikeGameStore();

    await gameStore.newGame(999n);

    const playAceBtn = await vi.waitFor(() => {
      const btn = wrapper.find('#play button[aria-label="Ace of Spades"]');
      expect(btn.exists()).toBe(true);
      return btn;
    });

    const dt = createDataTransfer();
    await playAceBtn.trigger("dragstart", { dataTransfer: dt });
    expect(gameStore.selectedCard?.card).toBe("AS");

    // Play stack 0 has 9♦ — invalid target for A♠
    const playStack0 = wrapper.findAll("#play .klondike-play-grid > div")[0]!;
    await playStack0.trigger("dragover", { dataTransfer: dt });
    expect(playStack0.classes()).not.toContain("drop-target");

    await playStack0.trigger("drop", { dataTransfer: dt });
    expect(playStore.stacks[0]?.map((c) => c.card)).toEqual(["9D"]);

    await playAceBtn.trigger("dragend");
    expect(gameStore.selectedCard).toBeNull();

    wrapper.unmount();
  });
});
