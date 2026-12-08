import { composeRefs } from './compose-refs.js';
import { useMemo } from 'react';
import type { ComponentRef, ReactElement, ReactNode, Ref, RefObject } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useNativeFocus } from './native-focus.js';
import type { TextStyle } from 'react-native';
import type { DirectionalFocus } from './directional-focus.js';
import type { OverlayFocusTarget } from './overlay-focus.js';

import { useComponentTheme } from './theme-context.js';

interface ChoiceProps {
  testID?: string | undefined;
  readonly target?: RefObject<ComponentRef<typeof View> | null> | undefined;
  readonly onLayout?: (() => void) | undefined;
  readonly role: 'checkbox' | 'radio' | 'switch';
  readonly label?: string | undefined;
  readonly hint?: string | undefined;
  readonly checked: boolean | 'mixed';
  readonly disabled: boolean;
  readonly minTarget: number;
  readonly gap: number;
  readonly labelStyle: TextStyle;
  readonly labelDetail?: ReactElement | undefined;
  readonly labelDetailGap?: number;
  readonly children: ReactNode;
  readonly copyAction?: ReactNode;
  readonly onActivate?: (() => void) | undefined;
  readonly controlRef?: Ref<OverlayFocusTarget> | undefined;
  readonly navigation?: DirectionalFocus | undefined;
  readonly indicator: (pressed: boolean, focused: boolean) => ReactNode;
}

export function FieldChoice({
  target,
  onLayout,
  role,
  label,
  hint,
  checked,
  disabled,
  minTarget,
  gap,
  labelStyle,
  labelDetail,
  labelDetailGap,
  children,
  copyAction,
  onActivate,
  controlRef,
  navigation,
  indicator,
  testID,
}: ChoiceProps): ReactElement {
  const { tokens, direction } = useComponentTheme();
  const { focused, focusEvents } = useNativeFocus(!disabled);
  const bindTarget = useMemo(() => composeRefs(target, controlRef), [controlRef, target]);
  const touchSize = Math.max(tokens['ki-control-size-touch'], minTarget);
  const labelText =
    children != null && children !== '' && children !== false ? (
      <Text style={labelStyle}>{children}</Text>
    ) : null;

  function activate(): void {
    if (!disabled) onActivate?.();
  }

  const control = (
    <Pressable
      ref={bindTarget}
      testID={copyAction ? undefined : testID}
      {...navigation}
      onLayout={onLayout}
      accessible
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ checked, disabled }}
      disabled={disabled}
      focusable={!disabled}
      {...focusEvents}
      onPress={activate}
      onAccessibilityTap={activate}
      style={{
        direction,
        alignSelf: 'flex-start',
        minWidth: touchSize,
        minHeight: touchSize,
        flexShrink: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap,
      }}
    >
      {({ pressed }) => (
        <>
          {indicator(pressed && !disabled, focused && !disabled)}
          {labelDetail ? (
            <View
              style={{ flexDirection: 'row', flexWrap: 'wrap', gap: labelDetailGap, flexShrink: 1 }}
            >
              {labelText}
              {labelDetail}
            </View>
          ) : (
            labelText
          )}
        </>
      )}
    </Pressable>
  );
  return copyAction ? (
    <View testID={testID} style={{ flexDirection: 'row', direction, alignItems: 'center', gap }}>
      {control}
      {copyAction}
    </View>
  ) : (
    control
  );
}
