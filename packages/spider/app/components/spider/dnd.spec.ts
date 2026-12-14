import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { setActivePinia, createPinia } from "pinia";
import SpiderPlayArea from "./PlayArea.vue";
import { useSpiderPlayStore } from "../../stores/play";
import { useSpiderGameStore } from "../../stores/game";
import { createSpiderCard, type SpiderCard } from "../../utils/deck";
import type { CardRank, CardSuit } from "#layers/core/app/utils/constants";

/**
 * Runs in vitest browser mode (see vitest.config.ts): pointer dragging
 * hit-tests real layout via `document.elementFromPoint`, which happy-dom
 * cannot provide.
 */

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

function centerOf(el: Element) {
  const rect = el.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

function firePointer(
  type: "pointerdown" | "pointermove" | "pointerup" | "pointercancel",
  target: EventTarget,
  x: number,
  y: number,
  pointerId = 1,
) {
  target.dispatchEvent(
    new PointerEvent(type, {
      pointerId,
      pointerType: "mouse",
      isPrimary: true,
      bubbles: true,
      composed: true,
      cancelable: true,
      clientX: x,
      clientY: y,
      buttons: type === "pointerup" || type === "pointercancel" ? 0 : 1,
    }),
  );
}

describe("Spider pointer drag and drop", () => {
  let portalHost: HTMLElement;

  beforeEach(() => {
    portalHost = document.createElement("div");
    portalHost.id = "portal";
    document.body.append(portalHost);
    setActivePinia(createPinia());
  });

  afterEach(() => {
    // Safety net: cancel any drag leaked by a failed assertion mid-gesture.
    firePointer("pointercancel", document.body, 0, 0);
    document
      .querySelectorAll(".test-scroll-spacer")
      .forEach((el) => el.remove());
    portalHost.remove();
  });

  it("drags a valid same-suit run onto a compatible column and rejects broken runs", async () => {
    const wrapper = await mountSuspended(SpiderPlayArea, {
      attachTo: document.body,
    });
    // Extra scroll room below the board: without it the document is barely
    // taller than the viewport and the board cannot be positioned away from
    // the controller's edge auto-scroll band.
    const spacer = document.createElement("div");
    spacer.className = "test-scroll-spacer";
    spacer.style.height = "1200px";
    document.body.append(spacer);
    // Center the board so drop points stay outside the auto-scroll band.
    wrapper.element.scrollIntoView({ block: "center" });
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
    expect(brokenTopCard.classes()).not.toContain("draggable");

    const sixOfSpades = wrapper.find('button[aria-label="Six of Spades"]');
    expect(sixOfSpades.classes()).toContain("draggable");

    // A broken run refuses to start a drag at all.
    const nineEl = brokenTopCard.element as HTMLButtonElement;
    const nineRect = nineEl.getBoundingClientRect();
    firePointer("pointerdown", nineEl, nineRect.left + 10, nineRect.top + 10);
    firePointer(
      "pointermove",
      document.body,
      nineRect.left + 50,
      nineRect.top + 50,
    );
    expect(gameStore.selectedCard).toBeNull();
    expect(document.querySelector(".pointer-drag-ghost")).toBeNull();
    firePointer(
      "pointerup",
      document.body,
      nineRect.left + 50,
      nineRect.top + 50,
    );

    // Drag the valid 6♠→5♠ run onto 7♥.
    const sixEl = sixOfSpades.element as HTMLButtonElement;
    const sixRect = sixEl.getBoundingClientRect();
    firePointer("pointerdown", sixEl, sixRect.left + 10, sixRect.top + 10);
    firePointer(
      "pointermove",
      document.body,
      sixRect.left + 40,
      sixRect.top + 40,
    );
    expect(gameStore.selectedCard?.card).toBe("6S");

    const col2 = wrapper.find('[data-spider-column="2"]');
    const col2Target = centerOf(col2.element);
    firePointer("pointermove", document.body, col2Target.x, col2Target.y);

    await vi.waitFor(() => {
      const sevenOfHearts = col2.element.querySelector(
        'button[aria-label="Seven of Hearts"]',
      );
      expect(sevenOfHearts?.classList.contains("drop-target")).toBe(true);
    });

    firePointer("pointerup", document.body, col2Target.x, col2Target.y);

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