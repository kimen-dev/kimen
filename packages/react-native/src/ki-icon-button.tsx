import { useFormAction, useFormDisabled } from './form-controller.js';
import type { ReactElement } from 'react';
import { View } from 'react-native';

import { canonicalGenUiViews } from './genui-registry.js';
import { useAnnouncement } from './activity.js';
import { useStandaloneDisclosure } from './clearable-disclosure.js';
import { markInteractive } from './interactive-mark.js';
import { Control, controlSize, controlTone, controlVariant, useSelection } from './control.js';
import { resolveKiIconButtonProps } from './generated/ki-icon-button.js';
import type { KiIconButtonProps } from './generated/ki-icon-button.js';
import { useLocalizer } from './locale-text.js';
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
    testID,
  } = resolveKiIconButtonProps(props);
  const text = useLocalizer('ki-icon-button');
  const disabled = useFormDisabled(ownDisabled);
  const theme = useComponentTheme('ki-icon-button');
  const selection = useSelection(selected, toggle, onKiChange);
  const checked = toggle ? selection.selected : pressed;
  const formAction = useFormAction(
    checked === undefined ? type : undefined,
    disabled || loading,
    onClick,
  );
  function activate() {
    selection.activate();
    if (formAction) void formAction.activate();
    else onClick?.();
  }

  const disclosure = useStandaloneDisclosure(expanded, disabled, loading, label, activate);
  useAnnouncement(loading && !disabled ? text('loadingLabel', loadingLabel) : undefined);
  return (
    <Control
      testID={testID}
      target={formAction?.target}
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
