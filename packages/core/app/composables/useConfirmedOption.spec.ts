import { afterEach, describe, expect, it, vi } from "vitest";
import { nextTick, ref } from "vue";
import { useConfirmedOption } from "./useConfirmedOption";

describe("useConfirmedOption", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("reverts local ref when confirmation is canceled and commits when confirmed", async () => {
    const storeValue = ref<"classic" | "vegas">("classic");
    const onConfirm = vi.fn((next: "classic" | "vegas") => {
      storeValue.value = next;
    });

    const option = useConfirmedOption({
      source: () => storeValue.value,
      confirmMessage: (next, prev) => `${prev}->${next}`,
      onConfirm,
    });

    const confirmMock = vi.fn().mockReturnValueOnce(false);
    vi.stubGlobal("confirm", confirmMock);

    option.value = "vegas";
    await nextTick();
    expect(confirmMock).toHaveBeenCalledWith("classic->vegas");
    expect(onConfirm).not.toHaveBeenCalled();
    expect(option.value).toBe("classic");

    confirmMock.mockReturnValueOnce(true);
    option.value = "vegas";
    await nextTick();
    expect(onConfirm).toHaveBeenCalledWith("vegas");
    expect(storeValue.value).toBe("vegas");
    expect(option.value).toBe("vegas");

    // External store update syncs without prompting
    storeValue.value = "classic";
    await nextTick();
    expect(option.value).toBe("classic");
    expect(confirmMock).toHaveBeenCalledTimes(2);
  });
});
