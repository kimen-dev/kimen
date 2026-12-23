import { useAuthoredField, useFormDisabled, useKiForm } from './form-controller.js';
import { plainSlotText } from './overlay-text.js';
import type { ComponentRef } from 'react';
import '#kimen-glyph/check';
import '#kimen-glyph/minus';
import { getIcon } from '#kimen-shared/icon-registry';
import { use, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { Text, View } from 'react-native';
import { canonicalGenUiViews } from './genui-registry.js';
import { markInteractive } from './interactive-mark.js';
import { SvgXml } from 'react-native-svg';

import { CheckboxOption } from './checkbox-option.js';
import { FieldChoice } from './field-choice.js';
import { fieldHint, fieldName, FieldMessage, useFieldError } from './field-ui.js';
import { resolveKiCheckboxProps } from './generated/ki-checkbox.js';
import type { KiCheckboxProps } from './generated/ki-checkbox.js';
import { useComponentTheme } from './theme-context.js';

export type { KiCheckboxProps } from './generated/ki-checkbox.js';

export function KiCheckbox(props: KiCheckboxProps): ReactElement {
  const options = resolveKiCheckboxProps(props);
  const { tokens, direction, boldText, reducedMotion, typography } =
    useComponentTheme('ki-checkbox');
  const group = use(CheckboxOption);
  const [mixedOverride, setMixedOverride] = useState(false);
  const [observed, setObserved] = useState(options.indeterminate);
  const [touched, setTouched] = useState(false);
  const custom = useFieldError(options.customError);
  if (observed !== options.indeterminate) {
    setObserved(options.indeterminate);
    setMixedOverride(false);
  }

  const target = useRef<ComponentRef<typeof View>>(null);
  const initial = useRef(options.defaultChecked ?? false);
  const [picked, setPicked] = useState(initial.current);
  const form = useKiForm();
  const hostOwned =
    options.provided.checked ||
    options.controlled === true ||
    (!form && options.defaultChecked === undefined);
  const checked = group?.checked ?? (hostOwned ? options.checked : picked);
  const mixed = options.indeterminate && (options.controlled === true || !mixedOverride);
  const disabled = useFormDisabled(options.disabled || Boolean(group?.disabled));
  const invalidMessage =
    touched && options.required && !group && !checked ? options.errorText : undefined;
  const field = useAuthoredField(
    {
      name: options.name,
      label: options.accessibilityLabel ?? plainSlotText(options.children),
      target,
      value: checked ? (options.value ?? 'on') : undefined,
      disabled,
      // The group validates its own selection.
      invalid: group
        ? false
        : (custom.error ?? (options.required && !checked ? (options.errorText ?? true) : false)),
      reset: () => {
        if (!hostOwned) setPicked(initial.current);
        custom.withdraw();
        setTouched(false);
        setMixedOverride(false);
      },
    },
    // Exactly one submission path: a named group submits the selection, and
    // an option of an unnamed one submits under its own name.
    !group || (!group.named && Boolean(options.name)),
  );
  const error = disabled ? undefined : (custom.error ?? field.error ?? invalidMessage);
  const size = options.size;
  const dimension =
    size === 'sm'
      ? tokens['ki-checkbox-sm-control-size']
      : size === 'lg'
        ? tokens['ki-checkbox-lg-control-size']
        : tokens['ki-checkbox-control-size'];
  const minTarget =
    size === 'sm'
      ? tokens['ki-checkbox-sm-min-target']
      : size === 'lg'
        ? tokens['ki-checkbox-lg-min-target']
        : tokens['ki-checkbox-min-target'];
  const labelHint = fieldHint(options.labelHint);
  const name = options.accessibilityLabel ?? plainSlotText(options.children);
  const state = mixed ? 'indeterminate' : checked ? 'checked' : 'unchecked';

  return (
    <View testID={options.testID} style={{ direction, alignSelf: 'flex-start', flexShrink: 1 }}>
      <FieldChoice
        target={target}
        onLayout={field.onLayout}
        copyAction={options.copyAction}
        role="checkbox"
        label={labelHint && name ? fieldName(name, labelHint) : options.accessibilityLabel}
        hint={fieldHint(error ?? options.helpText)}
        labelDetailGap={tokens['ki-checkbox-label-hint-gap']}
        labelDetail={
          labelHint ? (
            <Text
              accessible={false}
              importantForAccessibility={name ? 'no' : 'auto'}
              style={{ ...typography['caption-1'], color: tokens['ki-checkbox-label-hint-fg'] }}
            >
              {labelHint}
            </Text>
          ) : undefined
        }
        disabled={disabled}
        checked={mixed ? 'mixed' : checked}
        minTarget={minTarget}
        gap={size === 'sm' ? tokens['ki-checkbox-sm-gap'] : tokens['ki-checkbox-gap']}
        labelStyle={{
          fontFamily: tokens['ki-typography-family-base'],
          color: tokens['ki-text-high-em'],
          fontSize:
            size === 'sm'
              ? tokens['ki-checkbox-sm-label-font-size']
              : tokens['ki-checkbox-label-font-size'],
          lineHeight:
            size === 'sm'
              ? tokens['ki-checkbox-sm-label-line-height']
              : tokens['ki-checkbox-label-line-height'],
          fontWeight: boldText
            ? tokens['ki-typography-weight-body-bold']
            : tokens['ki-checkbox-label-font-weight'],
          flexShrink: 1,
        }}
        onActivate={() => {
          const next = !checked;
          options.onKiActivate?.({ current: checked, proposed: next });
          if (options.controlled) return;
          custom.withdraw();
          field.clearError();
          if (!group && !hostOwned) setPicked(next);
          setMixedOverride(true);
          setTouched(true);
          options.onInput?.({ checked: next });
          options.onChange?.({ checked: next });
          group?.onChange(next);
        }}
        indicator={(pressed, focused) => {
          const paint = disabled ? 'disabled' : pressed ? 'active' : 'rest';
          const glyph = mixed ? getIcon('minus') : checked ? getIcon('check') : undefined;
          const ink = error
            ? tokens['ki-checkbox-invalid-fg']
            : tokens[`ki-checkbox-${state}-${paint}-fg`];
          return (
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={{
                width: dimension,
                height: dimension,
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: tokens['ki-checkbox-border-width'],
                borderRadius: tokens['ki-checkbox-radius'],
                borderColor: error
                  ? tokens['ki-checkbox-invalid-border']
                  : tokens[`ki-checkbox-${state}-${paint}-border`],
                backgroundColor: error
                  ? tokens['ki-checkbox-invalid-bg']
                  : tokens[`ki-checkbox-${state}-${paint}-bg`],
                outlineColor: focused ? tokens['ki-checkbox-focus-ring-color'] : undefined,
                outlineWidth: focused ? tokens['ki-checkbox-focus-ring-width'] : undefined,
                outlineOffset: focused ? tokens['ki-checkbox-focus-ring-offset'] : undefined,
                transform:
                  pressed && !reducedMotion
                    ? [{ scale: tokens['ki-motion-scale-pressed'] }]
                    : undefined,
              }}
            >
              {glyph && (
                <SvgXml
                  xml={`<svg viewBox="0 0 24 24">${glyph}</svg>`}
                  width={dimension - 2 * tokens['ki-checkbox-border-width']}
                  height={dimension - 2 * tokens['ki-checkbox-border-width']}
                  color={ink}
                  stroke={ink}
                  fill="none"
                  strokeWidth={tokens['ki-checkbox-border-width']}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
            </View>
          );
        }}
      >
        {options.children}
      </FieldChoice>
      <FieldMessage help={options.helpText} error={error} />
    </View>
  );
}

markInteractive(KiCheckbox);

canonicalGenUiViews.set(KiCheckbox, 'ki-checkbox');
