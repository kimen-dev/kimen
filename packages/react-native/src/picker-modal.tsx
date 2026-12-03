import { useRef, useState } from 'react';
import type { ComponentRef, ReactElement, ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import type { ViewStyle } from 'react-native';

import { focusOverlayTarget } from './overlay-focus.js';
import type { OverlayFocusTarget, OverlayOpenerRef } from './overlay-focus.js';
import { OverlayModal } from './overlay-modal.js';
import { useComponentTheme } from './theme-context.js';

interface PickerModalProps {
  readonly open: boolean;
  readonly label: string;
  readonly closeLabel: string;
  readonly opener?: OverlayOpenerRef | undefined;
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
  const { tokens, typography } = useComponentTheme();
  return (
    <OverlayModal
      present={open}
      interactive={open}
      label={label}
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
      {(_entry, panel) => (
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          pointerEvents="box-none"
          style={{ flex: 1, justifyContent: 'center' }}
        >
          <View
            ref={panel}
            collapsable={false}
            style={{
              flexShrink: 1,
              marginStart: tokens['ki-layout-spacing-md'],
              marginEnd: tokens['ki-layout-spacing-md'],
              padding: tokens['ki-layout-spacing-sm'],
              gap: tokens['ki-layout-spacing-sm'],
              backgroundColor: tokens['ki-surface-raised'],
              borderRadius: tokens['ki-control-radius-track'],
              ...panelStyle,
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
        </KeyboardAvoidingView>
      )}
    </OverlayModal>
  );
}
