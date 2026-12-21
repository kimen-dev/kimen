import { useAuthoredField, useFormDisabled, useKiForm } from './form-controller.js';
import { plainSlotText } from './overlay-text.js';
import { useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import '#kimen-glyph/check';
import '#kimen-glyph/minus';
import { getIcon } from '#kimen-shared/icon-registry';
import type { ReactElement } from 'react';
import { processColor, View } from 'react-native';
import { markInteractive } from './interactive-mark.js';
import { SvgXml } from 'react-native-svg';

import { FieldChoice } from './field-choice.js';
import { fieldHint, FieldAffix, FieldMessage, useFieldError } from './field-ui.js';
import { resolveKiSwitchProps } from './generated/ki-switch.js';
import type { KiSwitchProps } from './generated/ki-switch.js';
import { legacyElevation } from './legacy-elevation.js';
import { useComponentTheme } from './theme-context.js';

export type { KiSwitchProps } from './generated/ki-switch.js';

export function KiSwitch(props: KiSwitchProps): ReactElement {
  const options = resolveKiSwitchProps(props);
  const { tokens, direction, boldText, reducedMotion, typography } = useComponentTheme('ki-switch');
  const custom = useFieldError(options.customError);
  const size =
    options.size === 'sm' || options.size === 'lg' || options.size === 'xl'
      ? options.size
      : undefined;
  const scale = size ? (`ki-switch-${size}` as const) : 'ki-switch';
  const shadow = tokens['ki-switch-thumb-shadow'];
  const elevation = legacyElevation(shadow);
  const formTarget = useRef<ComponentRef<typeof View>>(null);
  const initial = useRef(options.defaultChecked ?? false);
  const [picked, setPicked] = useState(initial.current);
  const form = useKiForm();
  const hostOwned = options.provided.checked || (!form && options.defaultChecked === undefined);
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-conversion -- JavaScript callers can supply an untyped checked value.
  const checked = hostOwned ? Boolean(options.checked) : picked;
  const disabled = useFormDisabled(options.disabled);
  const field = useAuthoredField({
    name: options.name,
    label: options.accessibilityLabel ?? plainSlotText(options.children),
    value: checked ? (options.value ?? 'on') : undefined,
    disabled,
    target: formTarget,
    invalid: custom.error,
    reset: () => {
      if (!hostOwned) setPicked(initial.current);
      custom.withdraw();
    },
  });
  const error = disabled ? undefined : (custom.error ?? field.error);
  const row = options.end !== undefined && options.end !== null && options.end !== false;
  const glyphColor =
    tokens[
      disabled
        ? 'ki-switch-glyph-disabled'
        : checked
          ? 'ki-switch-glyph-checked'
          : 'ki-switch-glyph-unchecked'
    ];
  const packed = processColor(glyphColor);
  const glyph =
    typeof packed === 'number' && packed >>> 24 === 0
      ? undefined
      : getIcon(checked ? 'check' : 'minus');

  return (
    <View
      testID={options.testID}
      style={{ direction, alignSelf: row ? 'stretch' : 'flex-start', flexShrink: 1 }}
    >
      <View
        style={{
          direction,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: row ? tokens['ki-switch-gap'] : undefined,
        }}
      >
        <View style={{ flexShrink: 1 }}>
          <FieldChoice
            target={formTarget}
            onLayout={field.onLayout}
            copyAction={options.copyAction}
            role="switch"
            label={options.accessibilityLabel}
            hint={fieldHint(error ?? options.helpText)}
            checked={checked}
            disabled={disabled}
            minTarget={tokens[`${scale}-min-target`]}
            gap={tokens[size === 'sm' ? 'ki-switch-sm-gap' : 'ki-switch-gap']}
            labelStyle={{
              ...typography['body-1'],
              fontSize: tokens[`${scale}-label-font-size`],
              lineHeight: tokens[`${scale}-label-line-height`],
              fontWeight: boldText
                ? tokens['ki-typography-weight-body-bold']
                : typography['body-1'].fontWeight,
              color: disabled ? tokens['ki-text-base-em'] : tokens['ki-text-high-em'],
              flexShrink: 1,
            }}
            onActivate={() => {
              custom.withdraw();
              field.clearError();
              if (!hostOwned) setPicked(!checked);
              options.onInput?.({ checked: !checked });
              options.onChange?.({ checked: !checked });
            }}
            indicator={(pressed, focused) => {
              const state = checked ? 'checked' : 'unchecked';
              const paint = disabled ? 'disabled' : pressed ? 'active' : 'rest';
              const prefix = `ki-switch-${state}-${paint}` as const;
              return (
                <View
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                  style={{
                    direction,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: checked ? 'flex-end' : 'flex-start',
                    width: tokens[`${scale}-track-width`],
                    height: tokens[`${scale}-track-height`],
                    paddingStart: tokens[`${scale}-thumb-inset`],
                    paddingEnd: tokens[`${scale}-thumb-inset`],
                    borderRadius: tokens[`${scale}-track-radius`],
                    borderWidth: tokens['ki-switch-border-width'],
                    borderColor: tokens[`${prefix}-border`],
                    backgroundColor: tokens[`${prefix}-track`],
                    outlineColor: focused ? tokens['ki-switch-focus-ring-color'] : undefined,
                    outlineWidth: focused ? tokens['ki-switch-focus-ring-width'] : undefined,
                    outlineOffset: focused ? tokens['ki-switch-focus-ring-offset'] : undefined,
                    transform:
                      pressed && !reducedMotion
                        ? [{ scale: tokens['ki-motion-scale-pressed'] }]
                        : undefined,
                  }}
                >
                  <View
                    style={{
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: tokens[`${scale}-thumb-width`],
                      height: tokens[`${scale}-thumb-size`],
                      borderRadius: tokens[`${scale}-thumb-radius`],
                      backgroundColor: tokens[`${prefix}-thumb`],
                      elevation,
                      boxShadow: elevation === undefined ? shadow : undefined,
                    }}
                  >
                    {glyph && (
                      <SvgXml
                        xml={`<svg viewBox="${checked ? '2 4 20 15' : '3 10 18 4'}">${glyph}</svg>`}
                        width={tokens['ki-switch-glyph-width']}
                        height={
                          tokens[checked ? 'ki-switch-glyph-height' : 'ki-switch-glyph-dash-height']
                        }
                        color={glyphColor}
                        stroke={glyphColor}
                        fill="none"
                        strokeWidth={tokens['ki-glyph-stroke-width']}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    )}
                  </View>
                </View>
              );
            }}
          >
            {options.children}
          </FieldChoice>
        </View>
        <FieldAffix>{options.end}</FieldAffix>
      </View>
      <FieldMessage help={options.helpText} error={error} />
    </View>
  );
}

markInteractive(KiSwitch);
