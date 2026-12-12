import { use } from 'react';
import { useFormAction, useFormDisabled } from './form-controller.js';
import type { ReactElement } from 'react';
import { View } from 'react-native';

import { readAccessibilityProp, nativeName } from './accessibility-props.js';
import { canonicalGenUiViews } from './genui-registry.js';
import { useAnnouncement } from './activity.js';
import { buttonText } from './button-text.js';
import { useStandaloneDisclosure } from './clearable-disclosure.js';
import { markInteractive } from './interactive-mark.js';
import { Control, controlSize, controlTone, controlVariant, useSelection } from './control.js';
import { resolveKiButtonProps } from './generated/ki-button.js';
import type { KiButtonProps } from './generated/ki-button.js';
import { GroupedControl } from './grouped-control.js';
import { allowsNavigation, navigateNative } from './navigation.js';
import { useLocalizer } from './locale-text.js';
import { plainText } from './plain-text.js';
import { useComponentTheme, useThemeContext } from './theme-context.js';

export type { KiButtonProps } from './generated/ki-button.js';

/** A text action, toggle or link styled by the native Kimen theme. */
export function KiButton(props: KiButtonProps): ReactElement {
  const resolved = resolveKiButtonProps(props);
  const localized = useLocalizer('ki-button');
  const {
    children,
    start,
    end,
    href,
    onClick,
    onKiActivate,
    onKiChange,
    accessibilityHint,
    controlled,
    current,
    disabled: ownDisabled,
    expanded,
    loading,
    loadingLabel,
    selected,
    toggle,
    variant,
    size,
    tone,
    type,
    name,
    value,
  } = resolved;
  const disabled = useFormDisabled(ownDisabled);
  const theme = useComponentTheme('ki-button');
  const { route } = useThemeContext();
  const group = use(GroupedControl);
  const destination = href?.trim();
  const interactiveToggle = !destination && toggle;
  const formAction = useFormAction(
    destination || interactiveToggle ? undefined : type,
    disabled || loading,
    onClick,
    name,
    value,
  );
  const selection = useSelection(selected, interactiveToggle, onKiChange, controlled, onKiActivate);
  const resolvedSize = controlSize(size);
  const label = readAccessibilityProp(resolved, nativeName);
  function activate() {
    if (!destination) selection.activate();
    else if (allowsNavigation(onClick)) navigateNative(destination, route);
    if (formAction) void formAction.activate();
    else onClick?.();
  }

  const disclosureState = destination || expanded === undefined ? undefined : expanded === 'true';
  const disclosure = useStandaloneDisclosure(
    disclosureState,
    disabled,
    loading,
    label ?? (disclosureState === undefined ? undefined : plainText(children, 'text')?.trim()),
    activate,
  );
  useAnnouncement(loading && !disabled ? localized('loadingLabel', loadingLabel) : undefined);
  return (
    <Control
      testID={resolved.testID}
      target={formAction?.target}
      variant={controlVariant(variant, 'ki-button', theme.theme)}
      tone={controlTone(tone)}
      size={resolvedSize}
      role={destination ? 'link' : interactiveToggle ? 'togglebutton' : 'button'}
      hint={accessibilityHint}
      label={label}
      disclosure={disclosure.handlers}
      state={{
        checked: interactiveToggle ? selection.selected : undefined,
        expanded: disclosure.expanded,
        selected: destination ? current : undefined,
      }}
      disabled={disabled}
      loading={loading}
      selected={selection.selected}
      toggle={interactiveToggle}
      onActivate={activate}
    >
      {(ink) => (
        <>
          {start != null && (
            <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              {start}
            </View>
          )}
          {buttonText(theme, resolvedSize, ink, children, group?.onTextLayout)}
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

canonicalGenUiViews.set(KiButton, 'ki-button');
