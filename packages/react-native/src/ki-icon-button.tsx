import type { ReactElement } from 'react';
import { View } from 'react-native';

import { canonicalGenUiViews } from './genui-registry.js';
import { useAnnouncement } from './activity.js';
import { standaloneDisclosure } from './clearable-disclosure.js';
import { markInteractive } from './interactive-mark.js';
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
  function activate() {
    selection.activate();
    onClick?.();
  }

  const disclosure = standaloneDisclosure(
    expanded,
    disabled || loading,
    label,
    toggle || onClick ? activate : undefined,
  );
  useAnnouncement(loading && !disabled ? loadingLabel : undefined);
  return (
    <Control
      variant={controlVariant(variant, 'ki-icon-button', theme.theme)}
      tone={controlTone(tone)}
      size={controlSize(size)}
      role={checked === undefined ? 'button' : 'togglebutton'}
      label={label}
      hint={accessibilityHint}
      disclosure={disclosure.handlers}
      state={{
        ...(checked === undefined ? {} : { checked }),
        expanded: disclosure.expanded,
      }}
      disabled={disabled}
      loading={loading}
      selected={selection.selected}
      toggle={toggle}
      iconOnly
      counter={counter}
      onActivate={activate}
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

canonicalGenUiViews.set(KiIconButton, 'ki-icon-button');
