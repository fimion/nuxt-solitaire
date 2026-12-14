import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick } from "vue";
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { setActivePinia, createPinia } from "pinia";
import KlondikeFinalArea from "./FinalArea.vue";
import KlondikePlayArea from "./PlayArea.vue";
import { useKlondikeFinalStore } from "../../stores/final";
import { useKlondikePlayStore } from "../../stores/play";
import { useKlondikeGameStore } from "../../stores/game";

/**
 * Runs in vitest browser mode (see vitest.config.ts): pointer dragging
 * hit-tests real layout via `document.elementFromPoint`, which happy-dom
 * cannot provide.
 */

const BoardHarness = defineComponent({
  name: "KlondikeDndHarness",
  setup() {
    return () =>
      h("div", { class: "board-harness" }, [
        // The real board grid gives the final row a definite height; without
        // it, CardStack's `height: 100%` collapses and the zone has no box.
        h("div", { id: "final", style: { height: "var(--card-height)" } }, [
          h(KlondikeFinalArea),
        ]),
        h("div", { id: "play" }, [h(KlondikePlayArea)]),
      ]);
  },
});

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

describe("Klondike pointer drag and drop (seed 999)", () => {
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

  it("drags A♠ from play stack 6 to Spades final stack and back onto 2♦ in play stack 3", async () => {
    const wrapper = await mountSuspended(BoardHarness, {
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
    expect(playAceBtn.classes()).toContain("draggable");

    const aceEl = playAceBtn.element as HTMLButtonElement;
    const aceRect = aceEl.getBoundingClientRect();
    firePointer("pointerdown", aceEl, aceRect.left + 10, aceRect.top + 10);
    firePointer(
      "pointermove",
      document.body,
      aceRect.left + 40,
      aceRect.top + 40,
    );

    expect(gameStore.selectedCard?.card).toBe("AS");

    const spadesIndex = finalStore.suits.indexOf("S");
    const spadesFinalStack = wrapper.findAll("#final .card-stack")[spadesIndex]!;
    const spadesTarget = centerOf(spadesFinalStack.element);
    firePointer("pointermove", document.body, spadesTarget.x, spadesTarget.y);

    await vi.waitFor(() => {
      expect(spadesFinalStack.classes()).toContain("drop-target");
    });

    firePointer("pointerup", document.body, spadesTarget.x, spadesTarget.y);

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
    expect(finalAceBtn.classes()).toContain("draggable");

    const finalAceEl = finalAceBtn.element as HTMLButtonElement;
    const finalRect = finalAceEl.getBoundingClientRect();
    firePointer(
      "pointerdown",
      finalAceEl,
      finalRect.left + 10,
      finalRect.top + 10,
    );
    firePointer(
      "pointermove",
      document.body,
      finalRect.left + 40,
      finalRect.top + 40,
    );

    expect(gameStore.selectedCard?.card).toBe("AS");

    const playStack3 = wrapper.findAll("#play .klondike-play-grid > div")[3]!;
    const twoOfDiamonds = playStack3.element.querySelector(
      'button[aria-label="Two of Diamonds"]',
    ) as HTMLButtonElement;
    const stack3Target = centerOf(twoOfDiamonds);
    firePointer("pointermove", document.body, stack3Target.x, stack3Target.y);

    await vi.waitFor(() => {
      expect(twoOfDiamonds.classList.contains("drop-target")).toBe(true);
    });

    firePointer("pointerup", document.body, stack3Target.x, stack3Target.y);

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

  it("rejects invalid drops and clears selection when the drag ends", async () => {
    const wrapper = await mountSuspended(BoardHarness, {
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
    const playStore = useKlondikePlayStore();
    const gameStore = useKlondikeGameStore();

    await gameStore.newGame(999n);

    const playAceBtn = await vi.waitFor(() => {
      const btn = wrapper.find('#play button[aria-label="Ace of Spades"]');
      expect(btn.exists()).toBe(true);
      return btn;
    });

    const aceEl = playAceBtn.element as HTMLButtonElement;
    const aceRect = aceEl.getBoundingClientRect();
    firePointer("pointerdown", aceEl, aceRect.left + 10, aceRect.top + 10);
    firePointer(
      "pointermove",
      document.body,
      aceRect.left + 40,
      aceRect.top + 40,
    );
    expect(gameStore.selectedCard?.card).toBe("AS");

    // Play stack 0 has 9♦ — invalid target for A♠
    const playStack0 = wrapper.findAll("#play .klondike-play-grid > div")[0]!;
    const stack0Target = centerOf(playStack0.element);
    firePointer("pointermove", document.body, stack0Target.x, stack0Target.y);
    await nextTick();
    expect(playStack0.element.querySelector(".drop-target")).toBeNull();

    firePointer("pointerup", document.body, stack0Target.x, stack0Target.y);

    await vi.waitFor(() => {
      expect(playStore.stacks[0]?.map((c) => c.card)).toEqual(["9D"]);
      expect(gameStore.selectedCard).toBeNull();
    });

    wrapper.unmount();
  });
});