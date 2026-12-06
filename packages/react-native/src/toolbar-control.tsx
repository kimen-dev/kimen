import { cloneElement, useId, useInsertionEffect, useLayoutEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { View } from 'react-native';
import type { AccessibilityState, PressableProps } from 'react-native';

import { readAccessibilityProp, nativeDisabled } from './accessibility-props.js';
import { useComponentTheme } from './theme-context.js';

interface ToolbarControlProps {
  readonly control: ReactElement<PressableProps>;
  readonly state: {
    readonly activate: () => void;
    readonly checked: AccessibilityState['checked'];
    readonly pressed: boolean;
    readonly radius: number;
  };
  readonly activation: { current: (() => void) | null };
  readonly publishChecked: (value: boolean | null | undefined) => void;
  readonly hidden: boolean;
  readonly updateFocus: (identity: string, focused: boolean) => void;
}

/** Preserve the authored control and its activation while presenting a menu proxy. */
export function ToolbarControl({
  control,
  state: { activate, checked, pressed, radius },
  activation,
  publishChecked,
  hidden,
  updateFocus,
}: ToolbarControlProps) {
  const { tokens } = useComponentTheme();
  const identity = useId();
  const [focused, setFocused] = useState(false);
  useInsertionEffect(() => {
    activation.current = activate;
    return () => {
      activation.current = null;
    };
  }, [activation, activate]);
  useLayoutEffect(() => {
    publishChecked(typeof checked === 'boolean' ? checked : undefined);
  }, [checked, publishChecked]);
  useLayoutEffect(
    () => () => {
      publishChecked(null);
    },
    [publishChecked],
  );
  useLayoutEffect(() => {
    if (!hidden)
      return () => {
        updateFocus(identity, false);
      };
  }, [hidden, identity, updateFocus]);
  const zero = tokens['ki-layout-spacing-zero'];
  const stroke = tokens['ki-control-border-width'];
  const shown =
    !readAccessibilityProp(control.props, nativeDisabled) &&
    control.props.importantForAccessibility !== 'no-hide-descendants';
  const full = pressed || focused;
  const width = focused ? tokens['ki-focus-ring-width'] : stroke;
  const mark = {
    position: 'absolute' as const,
    top: zero,
    bottom: zero,
    start: zero,
    end: zero,
    borderRadius: radius,
    borderWidth: full ? width : undefined,
    borderBottomWidth: width,
    borderColor: tokens['ki-surface-black'],
  };
  const content = control.props.children;
  return cloneElement(control, {
    onFocus: (event) => {
      control.props.onFocus?.(event);
      setFocused(true);
      updateFocus(identity, true);
    },
    onBlur: (event) => {
      control.props.onBlur?.(event);
      setFocused(false);
      updateFocus(identity, false);
    },
    children: (state) => (
      <>
        {typeof content === 'function' ? content(state) : content}
        {shown && (pressed || checked === true || focused) && (
          <View
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={mark}
          >
            <View
              style={{
                ...mark,
                top: width,
                bottom: width,
                start: width,
                end: width,
                borderRadius: Math.max(zero, radius - width),
                borderColor: tokens['ki-surface-white'],
              }}
            />
          </View>
        )}
      </>
    ),
  });
}
