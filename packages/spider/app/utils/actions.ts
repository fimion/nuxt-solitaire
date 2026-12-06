import type { EmptyCard } from "#layers/core/app/utils/card";
import { BaseAction } from "#layers/core/app/utils/actions";
import type { BaseSelection } from "#layers/core/app/utils/selections";
import {
  canPlaceOnSpiderTarget,
  isValidSpiderRun,
  type SpiderCard,
} from "./deck";
import { SpiderPlaySelection } from "./selections";
import { useSpiderPlayStore } from "../stores/play";

export class SpiderPlayStackAction extends BaseAction {
  readonly stack: number;

  constructor(stack: number, target: SpiderCard | EmptyCard | null) {
    super((cards) =>
      useSpiderPlayStore().concatCards(stack, cards as SpiderCard[]),
    );
    this.stack = stack;
    this.target = target;
  }

  override validate(selection: BaseSelection): boolean {
    if (
      selection instanceof SpiderPlaySelection &&
      selection.stack === this.stack
    ) {
      return false;
    }
    const cards = selection.cards as SpiderCard[];
    if (!isValidSpiderRun(cards)) {
      return false;
    }
    const topMoving = cards[0];
    if (!topMoving) {
      return false;
    }
    return canPlaceOnSpiderTarget(
      topMoving,
      this.target as SpiderCard | EmptyCard | null,
    );
  }
}
