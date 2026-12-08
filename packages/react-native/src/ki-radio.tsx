import { use, useCallback, useState } from 'react';
import type { ReactElement } from 'react';
import { Platform, View } from 'react-native';

import { canonicalGenUiViews } from './genui-registry.js';
import { markInteractive } from './interactive-mark.js';
import { RadioOption } from './radio-option.js';
import { FieldChoice } from './field-choice.js';
import { resolveKiRadioProps } from './generated/ki-radio.js';
import type { KiRadioProps } from './generated/ki-radio.js';
import type { OverlayFocusTarget } from './overlay-focus.js';
import { useComponentTheme } from './theme-context.js';

export type { KiRadioProps } from './generated/ki-radio.js';

export function KiRadio(props: KiRadioProps): ReactElement {
  const options = resolveKiRadioProps(props);
  const group = use(RadioOption);
  const [selected, setSelected] = useState(false);
  const { tokens, boldText, reducedMotion } = useComponentTheme('ki-radio');
  const checked = group?.checked ?? selected;
  const disabled = options.disabled || Boolean(group?.disabled);
  const recordTarget = group?.recordTarget;
  const targetKey = group?.targetKey;
  const android = Platform.OS === 'android';
  const bindTarget = useCallback(
    (target: OverlayFocusTarget | null) => {
      if (targetKey !== undefined) recordTarget?.(targetKey, target);
    },
    [recordTarget, targetKey],
  );

  return (
    <FieldChoice
      testID={options.testID}
      copyAction={options.copyAction}
      role="radio"
      label={options.accessibilityLabel}
      checked={checked}
      disabled={disabled}
      controlRef={android && recordTarget ? bindTarget : undefined}
      navigation={group?.navigation}
      minTarget={tokens['ki-radio-min-target']}
      gap={tokens['ki-radio-gap']}
      labelStyle={{
        fontFamily: tokens['ki-typography-family-base'],
        fontSize:
          group?.size === 'sm'
            ? tokens['ki-typography-size-body']
            : tokens['ki-radio-label-font-size'],
        lineHeight: tokens['ki-radio-label-line-height'],
        fontWeight: boldText
          ? tokens['ki-typography-weight-body-bold']
          : tokens['ki-radio-label-font-weight'],
        color: disabled ? tokens['ki-text-base-em'] : tokens['ki-text-high-em'],
        flexShrink: 1,
      }}
      indicator={(pressed, focused) => {
        const state = checked ? 'selected' : 'unselected';
        const paint = disabled ? 'disabled' : pressed ? 'active' : 'rest';
        return (
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={{
              alignItems: 'center',
              justifyContent: 'center',
              width: tokens['ki-radio-control-size'],
              height: tokens['ki-radio-control-size'],
              borderRadius: tokens['ki-radio-control-radius'],
              borderWidth: tokens['ki-radio-border-width'],
              borderColor: tokens[`ki-radio-${state}-${paint}-border`],
              backgroundColor: tokens[`ki-radio-${state}-${paint}-bg`],
              outlineColor: focused ? tokens['ki-radio-focus-ring-color'] : undefined,
              outlineWidth: focused ? tokens['ki-radio-focus-ring-width'] : undefined,
              outlineOffset: focused ? tokens['ki-radio-focus-ring-offset'] : undefined,
              transform:
                pressed && !reducedMotion
                  ? [{ scale: tokens['ki-motion-scale-pressed'] }]
                  : undefined,
            }}
          >
            {checked && (
              <View
                style={{
                  width: tokens['ki-radio-dot-size'],
                  height: tokens['ki-radio-dot-size'],
                  borderRadius: tokens['ki-radio-control-radius'],
                  backgroundColor: tokens[`ki-radio-${state}-${paint}-fg`],
                  boxShadow: tokens['ki-radio-dot-shadow'],
                }}
              />
            )}
          </View>
        );
      }}
      onActivate={
        group?.select ??
        (() => {
          setSelected(true);
        })
      }
    >
      {options.children}
    </FieldChoice>
  );
}

markInteractive(KiRadio);

canonicalGenUiViews.set(KiRadio, 'ki-radio');
