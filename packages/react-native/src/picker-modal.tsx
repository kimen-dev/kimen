import { useRef, useState } from 'react';
import type { ComponentRef, ReactElement, ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import type { ViewStyle } from 'react-native';

import { useMeasuredFrame, usePanelLayout } from './overlay-anchor.js';
import type { Frame } from './overlay-anchor.js';
import { focusOverlayTarget } from './overlay-focus.js';
import type { OverlayFocusTarget, OverlayOpenerRef } from './overlay-focus.js';
import { OverlayModal } from './overlay-modal.js';
import { useComponentTheme } from './theme-context.js';
import { EdgeLayer } from './overlay-layer-insets.js';

/**
 * Below the field when the panel fits, above it otherwise, kept inside the
 * area. Coordinates are relative to the area, start measured in the reading
 * direction. A small local rule keeps the picker out of the shared overlay
 * resolver, which would push the initial bundles past their ceiling.
 */
function besideField(
  field: Frame,
  panel: { width: number; height: number },
  area: Frame,
  gap: number,
  direction: 'ltr' | 'rtl',
): { top: number; start: number } {
  const below = field.y + field.height + gap;
  const above = field.y - gap - panel.height;
  const bottom = area.y + area.height;
  const y =
    below + panel.height <= bottom || above < area.y
      ? Math.max(area.y, Math.min(below, bottom - panel.height))
      : above;
  const left = Math.max(area.x, Math.min(field.x, area.x + area.width - panel.width));
  return {
    top: y - area.y,
    start: direction === 'rtl' ? area.x + area.width - left - panel.width : left - area.x,
  };
}

interface PickerModalProps {
  readonly open: boolean;
  readonly label: string;
  readonly closeLabel: string;
  readonly opener?: OverlayOpenerRef | undefined;
  /** The field the panel opens against when the opener is only part of it. */
  readonly anchor?: OverlayOpenerRef | undefined;
  /** The narrowest panel that fits its content, used when the field is narrower. */
  readonly minWidth?: number | undefined;
  readonly restoreFocus?: (() => void) | undefined;
  readonly initialFocus?: OverlayOpenerRef | undefined;
  readonly focusInitial?: (
    target: OverlayFocusTarget,
    list: ComponentRef<typeof ScrollView> | null,
  ) => void;
  readonly onClose: () => void;
  readonly closeAction?: ((target: OverlayOpenerRef) => ReactElement) | undefined;
  readonly header?: ReactNode;
  readonly children: ReactNode;
  readonly panelStyle?: ViewStyle;
  readonly listStyle?: ViewStyle;
}

export function PickerModal({
  open,
  label,
  closeLabel,
  opener,
  anchor: anchorRef,
  minWidth = 0,
  restoreFocus,
  initialFocus,
  focusInitial,
  onClose,
  closeAction,
  header,
  children,
  panelStyle,
  listStyle,
}: PickerModalProps): ReactElement {
  const closeRef = useRef<OverlayFocusTarget>(null);
  const listRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [focused, setFocused] = useState(false);
  const { tokens, typography, direction } = useComponentTheme();
  // The panel opens against the field that opened it, below it when it fits
  // and above it otherwise, at the field's width. Without a measured field
  // it stays centred.
  const field = useMeasuredFrame(open, undefined, anchorRef ?? opener, true);
  const viewport = useMeasuredFrame(open);
  const { panel: measuredPanel, onLayout: layoutPanel } = usePanelLayout(open);
  const anchor = field.frame;
  const area = viewport.frame;
  const width = anchor && area ? Math.min(Math.max(anchor.width, minWidth), area.width) : undefined;
  const position =
    anchor && area && measuredPanel && width !== undefined
      ? besideField(
          anchor,
          { width, height: Math.min(measuredPanel.height, area.height) },
          area,
          tokens['ki-anchored-surface-gap'],
          direction,
        )
      : undefined;
  const anchored = width !== undefined;
  // A list taller than the area gets the area's height: maxHeight alone does not
  // make an absolutely placed panel shrink its list on iOS, so the panel ran past
  // both edges of the screen.
  const height =
    anchored && area && measuredPanel && measuredPanel.height >= area.height
      ? area.height
      : undefined;
  return (
    <OverlayModal
      present={open}
      interactive={open}
      label={label}
      layer={EdgeLayer}
      openerRef={opener}
      restoreFocus={restoreFocus}
      initialFocus={() => {
        const target = initialFocus?.current ?? closeRef.current;
        if (target && focusInitial) focusInitial(target, listRef.current);
        else focusOverlayTarget(target);
      }}
      onEscape={onClose}
      onScrim={onClose}
    >
      {(_entry, panel, insets) => (
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          pointerEvents="box-none"
          style={{
            flex: 1,
            justifyContent: 'center',
            paddingTop: insets?.top,
            paddingBottom: insets?.bottom,
          }}
        >
          <View
            ref={viewport.ref}
            onLayout={viewport.measure}
            collapsable={false}
            pointerEvents="box-none"
            style={anchored ? { flex: 1 } : { flexShrink: 1 }}
          >
            <View
              ref={panel}
              collapsable={false}
              onLayout={layoutPanel}
              style={{
                flexShrink: 1,
                ...(anchored
                  ? {
                      position: 'absolute',
                      width,
                      maxHeight: area?.height,
                      height,
                      start: position?.start ?? tokens['ki-layout-spacing-zero'],
                      top: position?.top ?? tokens['ki-layout-spacing-zero'],
                      // Measured before it is placed, so it never flashes at the corner.
                      opacity: position ? undefined : tokens['ki-layout-spacing-zero'],
                    }
                  : {
                      marginStart: tokens['ki-layout-spacing-md'],
                      marginEnd: tokens['ki-layout-spacing-md'],
                    }),
                padding: tokens['ki-layout-spacing-sm'],
                gap: tokens['ki-layout-spacing-sm'],
                backgroundColor: tokens['ki-surface-raised'],
                borderRadius: tokens['ki-control-radius-track'],
                ...panelStyle,
                // Margins frame a centred panel; an anchored one is placed exactly.
                ...(anchored && {
                  marginStart: tokens['ki-layout-spacing-zero'],
                  marginEnd: tokens['ki-layout-spacing-zero'],
                }),
              }}
            >
              {header}
              <ScrollView
                ref={listRef}
                role="list"
                accessibilityLabel={label}
                keyboardShouldPersistTaps="handled"
                style={listStyle}
              >
                {children}
              </ScrollView>
              {closeAction?.(closeRef) ?? (
                <Pressable
                  ref={closeRef}
                  accessibilityRole="button"
                  accessibilityLabel={closeLabel}
                  onPress={onClose}
                  onAccessibilityTap={onClose}
                  onFocus={() => {
                    setFocused(true);
                  }}
                  onBlur={() => {
                    setFocused(false);
                  }}
                  style={({ pressed }) => ({
                    alignSelf: 'flex-end',
                    justifyContent: 'center',
                    alignItems: 'center',
                    minWidth: tokens['ki-control-size-touch'],
                    minHeight: tokens['ki-control-size-touch'],
                    borderRadius: tokens['ki-control-radius-item'],
                    backgroundColor: tokens[pressed ? 'ki-surface-s2' : 'ki-surface-transparent'],
                    paddingStart: tokens['ki-layout-spacing-sm'],
                    paddingEnd: tokens['ki-layout-spacing-sm'],
                    outlineColor: focused ? tokens['ki-focus-ring-color'] : undefined,
                    outlineWidth: focused ? tokens['ki-focus-ring-width'] : undefined,
                    outlineOffset: focused ? tokens['ki-focus-ring-offset'] : undefined,
                  })}
                >
                  <Text style={{ ...typography['body-1'], color: tokens['ki-text-high-em'] }}>
                    {closeLabel}
                  </Text>
                </Pressable>
              )}
            </View>
          </View>
        </KeyboardAvoidingView>
      )}
    </OverlayModal>
  );
}
