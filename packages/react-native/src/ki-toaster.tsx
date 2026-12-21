import { normalizeMax, queuedFlags } from '#kimen-shared/ki-toaster-queue';
import { Children, cloneElement, isValidElement, useLayoutEffect, useRef, useState } from 'react';
import { View } from 'react-native';

import type { KiToastProps } from './generated/ki-toast.js';
import type { KiToasterProps } from './generated/ki-toaster.js';
import { resolveKiToasterProps } from './generated/ki-toaster.js';
import { KiToast } from './ki-toast.js';
import { fullUsableExtent, useOverlayInsets } from './overlay-insets.js';
import { focusOverlayTarget } from './overlay-focus.js';
import type { OverlayFocusTarget } from './overlay-focus.js';
import { useLocalizer } from './locale-text.js';
import { OverlaySafeArea } from './overlay-safe-area.js';
import { useComponentTheme } from './theme-context.js';
import { ToastStack } from './toast-stack.js';

export type { KiToasterProps } from './generated/ki-toaster.js';

export function KiToaster(props: KiToasterProps) {
  const { children, label, max, onDismissFocus, placement, testID } = resolveKiToasterProps(props);
  const text = useLocalizer('ki-toaster');
  const { direction, tokens } = useComponentTheme('ki-toaster');
  const {
    window: { width, height },
    insets,
  } = useOverlayInsets();
  const [dismissed, setDismissed] = useState(new Map<string | number, boolean | undefined>());
  const [focused, setFocused] = useState<string | number | null>(null);
  const [engaged, setEngaged] = useState<string | number | null>(null);
  const [previous, setPrevious] = useState(children);
  const pending = useRef<{ key: string | number; index: number }>(null);
  const actions = useRef(new Map<string | number, OverlayFocusTarget>());
  const items = Children.toArray(children).flatMap((node) =>
    isValidElement<KiToastProps>(node) && node.type === KiToast && node.key != null
      ? [{ node, key: node.key }]
      : [],
  );

  if (previous !== children) {
    setPrevious(children);
    const next = new Map(
      items.flatMap(({ node, key }) => {
        const before = dismissed.get(key);
        return !dismissed.has(key) || node.props.dismissed !== before
          ? []
          : [[key, before] as const];
      }),
    );
    setDismissed(next);
  }
  const hidden = items.map(({ key, node }) => Boolean(node.props.dismissed) || dismissed.has(key));
  const focusIndex = items.findIndex(({ key }, index) => key === focused && !hidden[index]);
  const queued = queuedFlags(hidden, normalizeMax(max), focusIndex);
  const visible = items.some((_, index) => !hidden[index] && !queued[index]);

  useLayoutEffect(() => {
    const removal = pending.current;
    if (!removal || items.some(({ key }, i) => key === removal.key && !hidden[i])) return;
    pending.current = null;
    const next = items.slice(removal.index).find(({ key }) => actions.current.has(key));
    const previous = items
      .slice(0, removal.index)
      .reverse()
      .find(({ key }) => actions.current.has(key));
    const target = next ?? previous;
    if (target) focusOverlayTarget(actions.current.get(target.key));
    onDismissFocus?.();
  });

  if (!items.length) return null;

  const narrow = width < tokens['ki-layout-grid-fixed-breakpoint'];
  const top = !narrow && (placement === 'top-center' || placement === 'top-end');
  const center = narrow || placement === 'top-center' || placement === 'bottom-center';
  const zero = tokens['ki-layout-spacing-zero'];
  const inset = tokens['ki-toaster-inset-inline'];
  const availableWidth = Math.max(
    zero,
    width - (insets?.start ?? zero) - (insets?.end ?? zero) - 2 * inset,
  );

  return (
    <OverlaySafeArea
      testID={testID}
      insets={insets}
      pointerEvents="box-none"
      style={{ position: 'absolute', top: zero, start: zero, width, height, direction }}
    >
      <View
        pointerEvents="box-none"
        style={{
          flex: 1,
          justifyContent: top ? 'flex-start' : 'flex-end',
          alignItems: center ? 'center' : 'flex-end',
          paddingHorizontal: inset,
          paddingVertical: tokens['ki-toaster-inset-block'],
        }}
      >
        <View
          role={visible ? 'group' : undefined}
          accessibilityLabel={visible ? text('label', label) : undefined}
          pointerEvents="box-none"
          style={{
            gap: tokens['ki-toaster-gap'],
            width: fullUsableExtent,
            maxWidth: Math.min(availableWidth, tokens['ki-toast-width']),
          }}
        >
          {items.map(({ node, key }, index) => (
            <ToastStack.Provider
              key={key}
              value={{
                held:
                  focusIndex !== -1 ||
                  items.some((item, index) => item.key === engaged && !hidden[index]),
                onFocus: (value) => {
                  setFocused((previous) => (value ? key : previous === key ? null : previous));
                },
                onEngage: (value) => {
                  setEngaged((previous) => (value ? key : previous === key ? null : previous));
                },
                onDismissFocused: () => {
                  pending.current = { key, index };
                },
                registerDismiss: (target) => {
                  if (target) actions.current.set(key, target);
                  else actions.current.delete(key);
                },
              }}
            >
              {cloneElement(node, {
                queued: queued[index] ?? false,
                onKiDismiss: (detail) => {
                  setDismissed((value) => new Map(value).set(key, node.props.dismissed));
                  node.props.onKiDismiss?.(detail);
                },
              })}
            </ToastStack.Provider>
          ))}
        </View>
      </View>
    </OverlaySafeArea>
  );
}
