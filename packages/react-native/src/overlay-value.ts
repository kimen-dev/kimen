import { useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';

/** Mirror host changes while preserving the web component's locally mutable property. */
export function useOverlayValue<Value>(
  value: Value,
  provided: boolean,
): readonly [Value, Dispatch<SetStateAction<Value>>] {
  const [current, setCurrent] = useState(value);
  const [previous, setPrevious] = useState({ value, provided });
  if (previous.provided !== provided || !Object.is(previous.value, value)) {
    setPrevious({ value, provided });
    setCurrent(value);
    return [value, setCurrent] as const;
  }
  return [current, setCurrent] as const;
}
