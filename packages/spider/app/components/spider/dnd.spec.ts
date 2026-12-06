import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { setActivePinia, createPinia } from "pinia";
import SpiderPlayArea from "./PlayArea.vue";
import { useSpiderPlayStore } from "../../stores/play";
import { useSpiderGameStore } from "../../stores/game";
import { createSpiderCard, type SpiderCard } from "../../utils/deck";
import type { CardRank, CardSuit } from "#layers/core/app/utils/constants";

function makeCard(
  suit: CardSuit,
  rank: CardRank,
  faceUp = true,
  deckIndex = 0,
) {
  const card = createSpiderCard(rank, suit, deckIndex);
  card.faceUp = faceUp;
  return card;
}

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

describe("Spider native drag and drop", () => {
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

  it("drags a valid same-suit run onto a compatible column and rejects broken runs as draggable", async () => {
    const wrapper = await mountSuspended(SpiderPlayArea);
    const playStore = useSpiderPlayStore();
    const gameStore = useSpiderGameStore();

    // Column 0: broken run (9♥ on top of 8♠) -> 9♥ is not draggable, 8♠ is draggable
    // Column 1: valid same-suit run (6♠, 5♠) -> both draggable
    // Column 2: 7♥ -> valid drop target for 6♠, 5♠ (rank 7 accepts 6)
    const stacks: SpiderCard[][] = Array.from({ length: 10 }, () => []);
    stacks[0] = [makeCard("H", "9", true, 0), makeCard("S", "8", true, 0)];
    stacks[1] = [makeCard("S", "6", true, 0), makeCard("S", "5", true, 0)];
    stacks[2] = [makeCard("H", "7", true, 0)];
    playStore.$patch({ stacks });
    gameStore.selectCards(null);

    await vi.waitFor(() => {
      expect(
        wrapper.find('button[aria-label="Nine of Hearts"]').exists(),
      ).toBe(true);
    });

    const brokenTopCard = wrapper.find('button[aria-label="Nine of Hearts"]');
    expect(brokenTopCard.attributes("draggable")).toBe("false");

    const sixOfSpades = wrapper.find('button[aria-label="Six of Spades"]');
    expect(sixOfSpades.attributes("draggable")).toBe("true");

    const dt = createDataTransfer();
    await sixOfSpades.trigger("dragstart", { dataTransfer: dt });
    expect(gameStore.selectedCard?.card).toBe("6S");
    expect(dt.setData).toHaveBeenCalledWith("text/plain", "0-6S");

    const col2 = wrapper.find('[data-spider-column="2"]');
    await col2.trigger("dragover", { dataTransfer: dt });
    const sevenOfHearts = col2.find('button[aria-label="Seven of Hearts"]');
    expect(col2.classes()).not.toContain("drop-target");
    expect(sevenOfHearts.classes()).toContain("drop-target");

    await col2.trigger("drop", { dataTransfer: dt });
    await sixOfSpades.trigger("dragend");

    await vi.waitFor(() => {
      expect(playStore.stacks[1]).toHaveLength(0);
      expect(playStore.stacks[2]?.map((c) => c.card)).toEqual([
        "7H",
        "6S",
        "5S",
      ]);
      expect(gameStore.selectedCard).toBeNull();
    });

    wrapper.unmount();
  });
});
