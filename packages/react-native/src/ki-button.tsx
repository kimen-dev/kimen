import type { ReactElement } from 'react';
import { Text, View } from 'react-native';

import { markInteractive } from './interactive-mark.js';
import { Control, controlSize, controlTone, controlVariant, useSelection } from './control.js';
import { resolveKiButtonProps } from './generated/ki-button.js';
import type { KiButtonProps } from './generated/ki-button.js';
import { navigateNative } from './navigation.js';
import { useComponentTheme, useThemeContext } from './theme-context.js';

export type { KiButtonProps } from './generated/ki-button.js';

/** A text action, toggle or link styled by the native Kimen theme. */
export function KiButton(props: KiButtonProps): ReactElement {
  const resolved = resolveKiButtonProps(props);
  const {
    children,
    start,
    end,
    href,
    onClick,
    onKiChange,
    accessibilityHint,
    current,
    disabled,
    loading,
    loadingLabel,
    selected,
    toggle,
    variant,
    size,
    tone,
  } = resolved;
  // A list row can supply the native control's name when composing a trailing action.
  const accessibilityLabel =
    'accessibilityLabel' in resolved && typeof resolved.accessibilityLabel === 'string'
      ? resolved.accessibilityLabel
      : undefined;
  const theme = useComponentTheme('ki-button', 'ki-spinner');
  const { route } = useThemeContext();
  const destination = href?.trim();
  const interactiveToggle = !destination && toggle;
  const selection = useSelection(selected, interactiveToggle, onKiChange);
  const resolvedSize = controlSize(size);
  const { tokens, boldText } = theme;
  return (
    <Control
      variant={controlVariant(variant, 'ki-button', theme.theme)}
      tone={controlTone(tone)}
      size={resolvedSize}
      role={destination ? 'link' : interactiveToggle ? 'togglebutton' : 'button'}
      hint={accessibilityHint}
      label={accessibilityLabel}
      state={
        destination
          ? { selected: current }
          : interactiveToggle
            ? { checked: selection.selected }
            : {}
      }
      disabled={disabled}
      loading={loading}
      loadingLabel={loadingLabel}
      selected={selection.selected}
      toggle={interactiveToggle}
      onActivate={() => {
        if (destination) navigateNative(destination, route);
        else selection.activate();
        onClick?.();
      }}
    >
      {(ink) => (
        <>
          {start != null && (
            <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              {start}
            </View>
          )}
          <Text
            style={{
              fontFamily: tokens['ki-button-font-family'],
              fontSize: tokens[`ki-button-${resolvedSize}-font-size`],
              fontWeight: boldText
                ? tokens['ki-typography-weight-body-bold']
                : tokens['ki-button-font-weight'],
              lineHeight: tokens[`ki-button-${resolvedSize}-line-height`],
              color: ink,
              flexShrink: 1,
            }}
          >
            {children}
          </Text>
          {end != null && (
            <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              {end}
            </View>
          )}
        </>
      )}
    </Control>
  );
}

markInteractive(KiButton);
