import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { nextTick } from "vue";
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { setActivePinia, createPinia } from "pinia";
import { Card } from "#layers/core/app/utils/card";
import KlondikePage from "../../pages/klondike/index.vue";
import { useKlondikeFlopStore } from "../../stores/flop";

describe("KlondikeFlopArea responsive card sizing", () => {
  let portalHost: HTMLElement;

  beforeEach(() => {
    portalHost = document.createElement("div");
    portalHost.id = "portal";
    document.body.append(portalHost);
    setActivePinia(createPinia());
  });

  afterEach(async () => {
    await page.viewport(1024, 640);
    portalHost.remove();
  });

  it("keeps the revealed waste card the same width as a single card on mobile after pulling all 3 flop cards off", async () => {
    await page.viewport(375, 667);

    const wrapper = await mountSuspended(KlondikePage, {
      attachTo: document.body,
    });
    const flopStore = useKlondikeFlopStore();

    // Two 3-card flops so pulling off the top 3 cards reveals the card underneath.
    flopStore.flopCards([
      new Card("2", "C"),
      new Card("3", "D"),
      new Card("4", "H"),
    ]);
    flopStore.flopCards([
      new Card("5", "S"),
      new Card("6", "C"),
      new Card("7", "D"),
    ]);
    await nextTick();

    const deckCard = wrapper.find(".klondike-deck .card");
    expect(deckCard.exists()).toBe(true);
    const deckRect = deckCard.element.getBoundingClientRect();
    expect(deckRect.width).toBeGreaterThan(20);
    expect(deckRect.width).toBeLessThan(65);

    const firstFlopLeft = wrapper
      .findAll(".klondike-flop .card")[0]!
      .element.getBoundingClientRect().left;

    // While flop has 3, 2, and 1 cards, every visible card matches a single column width.
    for (const expectedCount of [3, 2, 1]) {
      const flopCards = wrapper.findAll(".klondike-flop .card");
      expect(flopCards).toHaveLength(expectedCount);
      for (const card of flopCards) {
        const rect = card.element.getBoundingClientRect();
        expect(rect.width).toBeCloseTo(deckRect.width, 0);
        expect(rect.height).toBeCloseTo(deckRect.height, 0);
      }
      flopStore.popCard();
      await nextTick();
    }

    // Now flop.length === 0 and the top card of flopStore.cards (2♣) is revealed.
    expect(flopStore.flop).toHaveLength(0);
    const revealedCards = wrapper.findAll(".klondike-flop .card");
    expect(revealedCards).toHaveLength(1);
    const revealedBtn = revealedCards[0]!;
    const revealedRect = revealedBtn.element.getBoundingClientRect();

    expect(revealedRect.width).toBeCloseTo(deckRect.width, 0);
    expect(revealedRect.height).toBeCloseTo(deckRect.height, 0);
    expect(revealedRect.left).toBeCloseTo(firstFlopLeft, 0);
    expect(revealedBtn.classes()).toContain("draggable");
    expect(revealedBtn.attributes("disabled")).toBeUndefined();

    // Pulling off the remaining revealed cards leaves the flop area empty.
    flopStore.popCard();
    flopStore.popCard();
    flopStore.popCard();
    await nextTick();
    expect(wrapper.findAll(".klondike-flop .card")).toHaveLength(0);

    wrapper.unmount();
  });
});
