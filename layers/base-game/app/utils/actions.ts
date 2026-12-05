import type { Card, EmptyCard } from "./card";
import type { BaseSelection } from "./selections";

export type ActionFn = (cards: Card[]) => void | Promise<void>;

/**
 * Base Action class shared across solitaire games.
 * Game layers extend BaseAction to implement game-specific move validation and execution.
 */
export class BaseAction {
  action: ActionFn | null;
  target: Card | EmptyCard | null;

  constructor(action: ActionFn | null) {
    this.action = action;
    this.target = null;
  }

  validate(_selection: BaseSelection): boolean {
    return true;
  }
}

/**
 * Built-in action that rejects the move and clears the active selection.
 */
export class ClearSelectionAction extends BaseAction {
  constructor() {
    super(null);
  }

  override validate(_selection: BaseSelection): boolean {
    return false;
  }
}
