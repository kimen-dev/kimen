import type { Ref, RefCallback } from 'react';

export function composeRefs<T>(...refs: readonly (Ref<T> | undefined)[]): RefCallback<T> {
  return (node) => {
    const cleanups = refs.map((ref) => {
      if (typeof ref === 'function') {
        const cleanup = ref(node);
        return typeof cleanup === 'function'
          ? cleanup
          : () => {
              ref(null);
            };
      }
      if (ref) {
        ref.current = node;
        return () => {
          ref.current = null;
        };
      }
      return undefined;
    });
    if (node !== null)
      return () => {
        for (const cleanup of cleanups) cleanup?.();
      };
  };
}
