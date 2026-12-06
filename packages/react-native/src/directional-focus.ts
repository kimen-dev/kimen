import { createContext, use, useCallback, useState } from 'react';
import type { Ref } from 'react';
import { Platform, findNodeHandle } from 'react-native';
import type { ViewProps } from 'react-native';
import type { OverlayFocusTarget } from './overlay-focus.js';

export type DirectionalFocus = Pick<
  ViewProps,
  'nextFocusForward' | 'nextFocusUp' | 'nextFocusDown' | 'nextFocusLeft' | 'nextFocusRight'
>;

export type RecordFocusTarget = (key: string, view: OverlayFocusTarget | null) => void;

export const ActionFocusOrder = createContext<{
  key: string;
  record: RecordFocusTarget;
  navigation: DirectionalFocus;
} | null>(null);

export function useActionFocusOrder(entry: Ref<OverlayFocusTarget> | undefined): {
  controlRef: Ref<OverlayFocusTarget> | undefined;
  navigation: DirectionalFocus | undefined;
} {
  const order = use(ActionFocusOrder);
  const key = order?.key;
  const record = order?.record;
  const bind = useCallback(
    (target: OverlayFocusTarget | null) => {
      if (key !== undefined) record?.(key, target);
      if (typeof entry !== 'function' && entry) entry.current = target;
      const cleanup = typeof entry === 'function' ? entry(target) : undefined;
      return () => {
        if (key !== undefined) record?.(key, null);
        if (typeof cleanup === 'function') cleanup();
        else if (typeof entry === 'function') entry(null);
        else if (entry) entry.current = null;
      };
    },
    [entry, key, record],
  );
  return {
    controlRef: record && Platform.OS === 'android' ? bind : entry,
    navigation: order?.navigation,
  };
}

export function useDirectionalFocus(): {
  targets: ReadonlyMap<string, number>;
  record: RecordFocusTarget;
} {
  const [targets, setTargets] = useState<ReadonlyMap<string, number>>(() => new Map());
  const record = useCallback<RecordFocusTarget>((key, view) => {
    if (Platform.OS !== 'android') return;
    const handle = view ? (findNodeHandle(view) ?? undefined) : undefined;
    setTargets((current) => {
      if (current.get(key) === handle) return current;
      const next = new Map(current);
      if (handle === undefined) next.delete(key);
      else next.set(key, handle);
      return next;
    });
  }, []);
  return { targets, record };
}

export function directions(
  previous: number | undefined,
  next: number | undefined,
  rtl: boolean,
  vertical: boolean,
): DirectionalFocus {
  return {
    nextFocusLeft: rtl ? next : previous,
    nextFocusRight: rtl ? previous : next,
    ...(vertical && { nextFocusUp: previous, nextFocusDown: next }),
  };
}
