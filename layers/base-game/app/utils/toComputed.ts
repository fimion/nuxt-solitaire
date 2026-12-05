import { computed, type ComputedRef } from "vue";
import _get from "lodash-es/get";

/**
 * Takes a reactive object and a path, returning a map of computed refs
 * for each property on the nested target object.
 */
export const toComputed = (
  obj: Record<string | number, unknown>,
  findThing: string | string[],
): Record<string | number, ComputedRef<unknown>> => {
  const myComputedValues: Record<string | number, ComputedRef<unknown>> = {};
  const target = _get(obj, findThing, {}) as Record<string, unknown>;
  Object.keys(target).forEach((key) => {
    myComputedValues[key] = computed(() =>
      _get(obj, [...(Array.isArray(findThing) ? findThing : [findThing]), key]),
    );
  });
  return myComputedValues;
};
