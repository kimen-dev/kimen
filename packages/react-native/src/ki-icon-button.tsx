import type { ReactElement } from 'react';
import { View } from 'react-native';

import { markInteractive } from './authored-interaction.js';
import { Control, controlSize, controlTone, controlVariant, useSelection } from './control.js';
import { resolveKiIconButtonProps } from './generated/ki-icon-button.js';
import type { KiIconButtonProps } from './generated/ki-icon-button.js';
import { useComponentTheme } from './theme-context.js';

export type { KiIconButtonProps } from './generated/ki-icon-button.js';

/** A named action or toggle with a decorative glyph. */
export function KiIconButton(props: KiIconButtonProps): ReactElement {
  const {
    children,
    selectedSlot,
    counter,
    label,
    pressed,
    expanded,
    accessibilityHint,
    onClick,
    onKiChange,
    disabled,
    loading,
    loadingLabel,
    selected,
    toggle,
    variant,
    size,
    tone,
  } = resolveKiIconButtonProps(props);
  const theme = useComponentTheme('ki-icon-button');
  const selection = useSelection(selected, toggle, onKiChange);
  const checked = toggle ? selection.selected : pressed;
  return (
    <Control
      variant={controlVariant(variant, 'ki-icon-button', theme.theme)}
      tone={controlTone(tone)}
      size={controlSize(size)}
      role={checked === undefined ? 'button' : 'togglebutton'}
      label={label}
      hint={accessibilityHint}
      state={{
        ...(checked === undefined ? {} : { checked }),
        ...(expanded === undefined ? {} : { expanded }),
      }}
      disabled={disabled}
      loading={loading}
      loadingLabel={loadingLabel}
      selected={selection.selected}
      toggle={toggle}
      iconOnly
      counter={counter}
      onActivate={() => {
        selection.activate();
        onClick?.();
      }}
    >
      {() => (
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {selection.selected ? (selectedSlot ?? children) : children}
        </View>
      )}
    </Control>
  );
}

markInteractive(KiIconButton);
