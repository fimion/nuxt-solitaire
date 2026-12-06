import { BaseSelection } from "#layers/core/app/utils/selections";
import type { SpiderCard } from "./deck";
import { useSpiderPlayStore } from "../stores/play";

export class SpiderPlaySelection extends BaseSelection {
  readonly stack: number;
  override cards: SpiderCard[];

  constructor(stack: number, cards: SpiderCard[]) {
    super(cards);
    this.stack = stack;
    this.cards = cards;
    this.cleanUp = (c) =>
      useSpiderPlayStore().spliceCards(stack, c as SpiderCard[]);
  }
}
