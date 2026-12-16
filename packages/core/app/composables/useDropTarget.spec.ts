import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick, ref } from "vue";
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { startPointerDrag } from "../utils/dnd";
import { useDropTarget } from "./useDropTarget";

/**
 * These specs run in vitest browser mode (see vitest.config.ts): the pointer
 * drag controller hit-tests `document.elementFromPoint`, which needs real
 * layout and real pointer events — happy-dom provides neither.
 */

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

async function mountHarness(options: { tall?: boolean } = {}) {
  const handles = {
    onStart: vi.fn(),
    onEnd: vi.fn(),
    onDropA: vi.fn(),
    onDropB: vi.fn(),
    onSourceClick: vi.fn(),
    canDropA: ref(true),
    canDropB: ref(true),
  };

  const Harness = defineComponent({
    name: "PointerDragHarness",
    setup() {
      const zoneA = useDropTarget({
        canDrop: () => handles.canDropA.value,
        onDrop: () => handles.onDropA(),
      });
      const zoneB = useDropTarget({
        canDrop: () => handles.canDropB.value,
        onDrop: () => handles.onDropB(),
      });

      return () =>
        h(
          "div",
          { style: { height: `${options.tall ? 3000 : 400}px` } },
          [
            h(
              "div",
              { id: "stack", style: { width: "80px", height: "240px" } },
              [
                h(
                  "button",
                  {
                    id: "source",
                    style: { width: "80px", height: "80px" },
                    onPointerdown: (event: PointerEvent) =>
                      startPointerDrag(event, {
                        stackSize: 3,
                        onStart: handles.onStart,
                        onEnd: handles.onEnd,
                      }),
                    onClick: handles.onSourceClick,
                  },
                  "source",
                ),
                h(
                  "div",
                  { id: "card-2", style: { width: "80px", height: "80px" } },
                  "2",
                ),
                h(
                  "div",
                  { id: "card-3", style: { width: "80px", height: "80px" } },
                  "3",
                ),
              ],
            ),
            h(
              "div",
              {
                id: "zone-a",
                ref: zoneA.dropZoneRef,
                class: { "drop-target": zoneA.isDropTarget.value },
                style: { width: "200px", height: "80px" },
              },
              "A",
            ),
            h(
              "div",
              {
                id: "zone-b",
                ref: zoneB.dropZoneRef,
                class: { "drop-target": zoneB.isDropTarget.value },
                style: { width: "200px", height: "80px" },
              },
              "B",
            ),
          ],
        );
    },
  });

  const wrapper = await mountSuspended(Harness, {
    attachTo: document.body,
  });
  // Extra scroll room below the harness: without it the document is barely
  // taller than the viewport and the harness cannot be positioned away from
  // the controller's edge auto-scroll band.
  const spacer = document.createElement("div");
  spacer.className = "test-scroll-spacer";
  spacer.style.height = "1200px";
  document.body.append(spacer);
  // Center the harness so drop points stay outside the auto-scroll band;
  // the tall harness starts at the top so the drag has room to scroll down.
  wrapper.element.scrollIntoView({
    block: options.tall ? "start" : "center",
  });
  return { wrapper, handles };
}

describe("pointer drag controller", () => {
  afterEach(() => {
    // Safety net: cancel any drag leaked by a failed assertion mid-gesture.
    firePointer("pointercancel", document.body, 0, 0);
    document
      .querySelectorAll(".test-scroll-spacer")
      .forEach((el) => el.remove());
    window.scrollTo(0, 0);
  });

  it("keeps a below-threshold press a tap: no drag starts, clicks flow through", async () => {
    const { wrapper, handles } = await mountHarness();
    const source = document.querySelector<HTMLButtonElement>("#source")!;
    const { x, y } = centerOf(source);

    firePointer("pointerdown", source, x, y);
    firePointer("pointermove", document.body, x + 3, y + 3);
    firePointer("pointerup", document.body, x + 3, y + 3);

    expect(handles.onStart).not.toHaveBeenCalled();
    expect(document.querySelector(".pointer-drag-ghost")).toBeNull();
    expect(
      document.documentElement.classList.contains("dnd-dragging"),
    ).toBe(false);

    source.click();
    expect(handles.onSourceClick).toHaveBeenCalledTimes(1);

    wrapper.unmount();
  });

  it("starts a drag past the threshold: selects, ghosts the stack, follows the pointer", async () => {
    const { wrapper, handles } = await mountHarness();
    const source = document.querySelector<HTMLButtonElement>("#source")!;
    const { x, y } = centerOf(source);

    firePointer("pointerdown", source, x, y);
    firePointer("pointermove", document.body, x + 40, y + 10);

    expect(handles.onStart).toHaveBeenCalledTimes(1);
    const ghost = document.querySelector<HTMLElement>(".pointer-drag-ghost");
    expect(ghost).not.toBeNull();
    expect(ghost!.children).toHaveLength(3);
    expect(document.documentElement.classList.contains("dnd-dragging")).toBe(
      true,
    );

    const leftBefore = ghost!.getBoundingClientRect().left;
    firePointer("pointermove", document.body, x + 140, y + 10);
    const leftAfter = ghost!.getBoundingClientRect().left;
    expect(leftAfter - leftBefore).toBeCloseTo(100, 0);

    firePointer("pointerup", document.body, x + 140, y + 10);
    await nextTick();

    expect(document.querySelector(".pointer-drag-ghost")).toBeNull();
    expect(handles.onEnd).toHaveBeenCalledTimes(1);
    expect(
      document.documentElement.classList.contains("dnd-dragging"),
    ).toBe(false);

    wrapper.unmount();
  });

  it("highlights only the zone under the pointer when canDrop allows", async () => {
    const { wrapper, handles } = await mountHarness();
    handles.canDropB.value = false;
    const source = document.querySelector<HTMLButtonElement>("#source")!;
    const zoneA = document.querySelector("#zone-a")!;
    const zoneB = document.querySelector("#zone-b")!;
    const { x, y } = centerOf(source);
    const a = centerOf(zoneA);
    const b = centerOf(zoneB);

    firePointer("pointerdown", source, x, y);
    firePointer("pointermove", document.body, x + 40, y + 10);
    firePointer("pointermove", document.body, a.x, a.y);
    await nextTick();
    expect(zoneA.classList.contains("drop-target")).toBe(true);
    expect(zoneB.classList.contains("drop-target")).toBe(false);

    // Moving onto the invalid zone clears the highlight.
    firePointer("pointermove", document.body, b.x, b.y);
    await nextTick();
    expect(zoneA.classList.contains("drop-target")).toBe(false);
    expect(zoneB.classList.contains("drop-target")).toBe(false);

    // Flipping canDrop re-highlights on the next hit-test.
    handles.canDropB.value = true;
    firePointer("pointermove", document.body, b.x, b.y);
    await nextTick();
    expect(zoneB.classList.contains("drop-target")).toBe(true);

    firePointer("pointerup", document.body, b.x, b.y);
    await nextTick();
    wrapper.unmount();
  });

  it("drops onto a valid zone: runs onDrop, clears the highlight, ends the drag", async () => {
    const { wrapper, handles } = await mountHarness();
    const source = document.querySelector<HTMLButtonElement>("#source")!;
    const zoneA = document.querySelector("#zone-a")!;
    const { x, y } = centerOf(source);
    const a = centerOf(zoneA);

    firePointer("pointerdown", source, x, y);
    firePointer("pointermove", document.body, x + 40, y + 10);
    firePointer("pointermove", document.body, a.x, a.y);
    await nextTick();
    expect(zoneA.classList.contains("drop-target")).toBe(true);

    firePointer("pointerup", document.body, a.x, a.y);
    await nextTick();

    expect(handles.onDropA).toHaveBeenCalledTimes(1);
    expect(handles.onEnd).toHaveBeenCalledTimes(1);
    expect(zoneA.classList.contains("drop-target")).toBe(false);
    expect(document.querySelector(".pointer-drag-ghost")).toBeNull();

    wrapper.unmount();
  });

  it("rejects an invalid drop but still ends the drag and clears the selection", async () => {
    const { wrapper, handles } = await mountHarness();
    handles.canDropA.value = false;
    const source = document.querySelector<HTMLButtonElement>("#source")!;
    const zoneA = document.querySelector("#zone-a")!;
    const { x, y } = centerOf(source);
    const a = centerOf(zoneA);

    firePointer("pointerdown", source, x, y);
    firePointer("pointermove", document.body, x + 40, y + 10);
    firePointer("pointermove", document.body, a.x, a.y);
    await nextTick();
    expect(zoneA.classList.contains("drop-target")).toBe(false);

    firePointer("pointerup", document.body, a.x, a.y);
    await nextTick();

    expect(handles.onDropA).not.toHaveBeenCalled();
    expect(handles.onEnd).toHaveBeenCalledTimes(1);

    wrapper.unmount();
  });

  it("ends the drag on pointercancel without dropping", async () => {
    const { wrapper, handles } = await mountHarness();
    const source = document.querySelector<HTMLButtonElement>("#source")!;
    const zoneA = document.querySelector("#zone-a")!;
    const { x, y } = centerOf(source);
    const a = centerOf(zoneA);

    firePointer("pointerdown", source, x, y);
    firePointer("pointermove", document.body, x + 40, y + 10);
    firePointer("pointermove", document.body, a.x, a.y);
    await nextTick();

    firePointer("pointercancel", document.body, a.x, a.y);

    expect(handles.onDropA).not.toHaveBeenCalled();
    expect(handles.onEnd).toHaveBeenCalledTimes(1);
    expect(document.querySelector(".pointer-drag-ghost")).toBeNull();

    wrapper.unmount();
  });

  it("swallows the click that follows a real drag, then restores clicks", async () => {
    const { wrapper, handles } = await mountHarness();
    const source = document.querySelector<HTMLButtonElement>("#source")!;
    const { x, y } = centerOf(source);

    firePointer("pointerdown", source, x, y);
    firePointer("pointermove", document.body, x + 40, y + 10);
    firePointer("pointerup", document.body, x + 40, y + 10);
    await nextTick();

    source.click();
    expect(handles.onSourceClick).not.toHaveBeenCalled();

    source.click();
    expect(handles.onSourceClick).toHaveBeenCalledTimes(1);

    wrapper.unmount();
  });

  it("auto-scrolls the page when dragging near the bottom edge", async () => {
    const { wrapper } = await mountHarness({ tall: true });
    window.scrollTo(0, 0);
    const source = document.querySelector<HTMLButtonElement>("#source")!;
    const { x, y } = centerOf(source);

    firePointer("pointerdown", source, x, y);
    firePointer("pointermove", document.body, x + 40, y + 40);
    firePointer("pointermove", document.body, x + 40, window.innerHeight - 20);

    await vi.waitFor(
      () => {
        expect(window.scrollY).toBeGreaterThan(0);
      },
      { timeout: 3000 },
    );

    // Leaving the band stops the scrolling.
    const scrolled = window.scrollY;
    const midY = Math.round(window.innerHeight / 2);
    firePointer("pointermove", document.body, x + 40, midY);
    const settled = Promise.withResolvers<void>();
    setTimeout(settled.resolve, 120);
    await settled.promise;
    expect(window.scrollY).toBe(scrolled);

    firePointer("pointerup", document.body, x + 40, midY);
    wrapper.unmount();
  });
});