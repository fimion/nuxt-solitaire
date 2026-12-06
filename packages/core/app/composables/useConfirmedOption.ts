import { ref, watch, type Ref } from "vue";

export interface UseConfirmedOptionConfig<T> {
  /** Getter returning the current store/persisted value. */
  source: () => T;
  /** Builds the confirmation prompt when the user selects a new value. */
  confirmMessage: (nextValue: T, currentValue: T) => string;
  /** Runs when the user confirms the change. */
  onConfirm: (nextValue: T) => void | Promise<void>;
}

/**
 * Creates a v-model-compatible ref synced to `source()` that prompts the user
 * with `confirm()` before applying changes, reverting cleanly if canceled.
 */
export function useConfirmedOption<T>(
  config: UseConfirmedOptionConfig<T>,
): Ref<T> {
  const localValue = ref(config.source()) as Ref<T>;

  watch(config.source, (value) => {
    localValue.value = value;
  });

  watch(localValue, (value, oldValue) => {
    if (value !== config.source()) {
      const confirmed = globalThis.confirm(
        config.confirmMessage(value, oldValue),
      );
      if (confirmed) {
        config.onConfirm(value);
      } else {
        localValue.value = config.source();
      }
    }
  });

  return localValue;
}
