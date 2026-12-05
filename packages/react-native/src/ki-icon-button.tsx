import { useFormAction, useFormDisabled } from './form-controller.js';
import type { ReactElement } from 'react';
import { Platform, View } from 'react-native';

import { canonicalGenUiViews } from './genui-registry.js';
import { useAnnouncement } from './activity.js';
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
    disabled: ownDisabled,
    loading,
    loadingLabel,
    selected,
    toggle,
    variant,
    size,
    tone,
    type,
  } = resolveKiIconButtonProps(props);
  const disabled = useFormDisabled(ownDisabled);
  const theme = useComponentTheme('ki-icon-button');
  const selection = useSelection(selected, toggle, onKiChange);
  const checked = toggle ? selection.selected : pressed;
  const formAction = useFormAction(
    checked === undefined ? type : undefined,
    disabled || loading,
    onClick,
  );
  const android = Platform.OS === 'android';
  const reportedExpanded = android && disabled ? undefined : expanded;
  useAnnouncement(loading && !disabled ? loadingLabel : undefined);
  return (
    <Control
      target={formAction?.target}
      // Android retains its expanded tag until the host is replaced.
      key={android && reportedExpanded !== undefined ? 1 : undefined}
      variant={controlVariant(variant, 'ki-icon-button', theme.theme)}
      tone={controlTone(tone)}
      size={controlSize(size)}
      role={checked === undefined ? 'button' : 'togglebutton'}
      label={label}
      hint={accessibilityHint}
      state={{
        ...(checked === undefined ? {} : { checked }),
        ...(reportedExpanded === undefined ? {} : { expanded: reportedExpanded }),
      }}
      disabled={disabled}
      loading={loading}
      selected={selection.selected}
      toggle={toggle}
      iconOnly
      counter={counter}
      onActivate={() => {
        selection.activate();
        if (formAction) void formAction.activate();
        else onClick?.();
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

canonicalGenUiViews.set(KiIconButton, 'ki-icon-button');
