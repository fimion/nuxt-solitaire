import { describe, expect, it } from "vitest";
import { mountSuspended } from "@nuxt/test-utils/runtime";
import IndexPage from "./index.vue";

describe("Root game list page", () => {
  it("renders a list of links to each registered game subfolder", async () => {
    const wrapper = await mountSuspended(IndexPage);
    const links = wrapper.findAll("ul.game-list a");

    expect(links.length).toBeGreaterThanOrEqual(1);

    const klondikeLink = links.find((link) =>
      link.text().includes("Klondike"),
    );
    expect(klondikeLink).toBeDefined();
    expect(klondikeLink!.attributes("href")).toBe("/klondike");

    const spiderLink = links.find((link) => link.text().includes("Spider"));
    expect(spiderLink).toBeDefined();
    expect(spiderLink!.attributes("href")).toBe("/spider");

    wrapper.unmount();
  });
});
