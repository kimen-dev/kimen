import type { ReactElement } from 'react';
import { Text, View } from 'react-native';

import { readAccessibilityProp, nativeName } from './accessibility-props.js';
import { canonicalGenUiViews } from './genui-registry.js';
import { useAnnouncement } from './activity.js';
import { useStandaloneDisclosure } from './clearable-disclosure.js';
import { markInteractive } from './interactive-mark.js';
import { Control, controlSize, controlTone, controlVariant, useSelection } from './control.js';
import { resolveKiButtonProps } from './generated/ki-button.js';
import type { KiButtonProps } from './generated/ki-button.js';
import { allowsNavigation, navigateNative } from './navigation.js';
import { plainText } from './plain-text.js';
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
    onKiActivate,
    onKiChange,
    accessibilityHint,
    controlled,
    current,
    disabled,
    expanded,
    loading,
    loadingLabel,
    selected,
    toggle,
    variant,
    size,
    tone,
  } = resolved;
  const theme = useComponentTheme('ki-button', 'ki-spinner');
  const { route } = useThemeContext();
  const destination = href?.trim();
  const interactiveToggle = !destination && toggle;
  const selection = useSelection(selected, interactiveToggle, onKiChange, controlled, onKiActivate);
  const resolvedSize = controlSize(size);
  const { tokens, boldText } = theme;
  const label = readAccessibilityProp(resolved, nativeName);
  function activate() {
    if (!destination) selection.activate();
    else if (allowsNavigation(onClick)) navigateNative(destination, route);
    onClick?.();
  }

  const disclosureState = destination || expanded === undefined ? undefined : expanded === 'true';
  const disclosure = useStandaloneDisclosure(
    disclosureState,
    disabled,
    loading,
    label ?? (disclosureState === undefined ? undefined : plainText(children, 'text')?.trim()),
    activate,
  );
  useAnnouncement(loading && !disabled ? loadingLabel : undefined);
  return (
    <Control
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

canonicalGenUiViews.set(KiButton, 'ki-button');
