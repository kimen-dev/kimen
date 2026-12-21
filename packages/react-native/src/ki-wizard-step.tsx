import {
  use,
  useId,
  useImperativeHandle,
  useInsertionEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { ComponentRef } from 'react';
import { Platform, Text, View } from 'react-native';

import { canonicalGenUiViews } from './genui-registry.js';
import { FormSubmitRequest } from './form-controller.js';
import type { KiNativeFormController } from './form-controller.js';
import { resolveKiWizardStepProps } from './generated/ki-wizard-step.js';
import type { KiWizardStepProps } from './generated/ki-wizard-step.js';
import { KiForm } from './ki-form.js';
import { useLocalizer } from './locale-text.js';
import { focusOverlayTarget } from './overlay-focus.js';
import { useComponentTheme } from './theme-context.js';
import { WizardPosition } from './wizard-owner.js';
import type { WizardStepController } from './wizard-owner.js';

export type {
  KiFormField,
  KiFormSchema,
  KiWizardStepProps,
  Scalar,
} from './generated/ki-wizard-step.js';

export function KiWizardStep(props: KiWizardStepProps) {
  const {
    active,
    children,
    chooseLabel,
    description,
    integerLabel,
    label,
    maxLengthLabel,
    minLengthLabel,
    schema,
    stepId,
    wizardStepRef,
    testID,
  } = resolveKiWizardStepProps(props);
  const localized = useLocalizer('ki-wizard-step');
  const { direction, tokens, typography } = useComponentTheme('ki-wizard-step');
  const owner = use(WizardPosition);
  const identity = useId();
  const shown = owner ? owner.selection === identity : active;
  const title = useRef<ComponentRef<typeof View>>(null);
  const form = useRef<KiNativeFormController>(null);
  const committedVisible = useRef(shown);
  useInsertionEffect(() => {
    committedVisible.current = shown;
  }, [shown]);

  const [controller] = useState<WizardStepController>(() => ({
    validate: async () => (await form.current?.validate(false)) ?? false,
    getFormData: async () => (await form.current?.getFormData()) ?? [],
    async focusStep(invalid = false) {
      if (!committedVisible.current) return;
      if (!invalid || (await form.current?.validate(true))) focusOverlayTarget(title.current);
    },
  }));
  useImperativeHandle(wizardStepRef, () => controller, [controller]);
  const order = owner?.order;
  const register = owner?.register;
  useLayoutEffect(() => {
    if (order !== undefined)
      return register?.({ id: stepId?.trim() ?? '', label, order, identity, controller });
  }, [order, register, stepId, label, identity, controller]);

  const android = Platform.OS === 'android';
  return (
    <View
      testID={testID}
      role={android ? undefined : 'region'}
      accessibilityLabel={label}
      accessible={false}
      focusable={false}
      accessibilityElementsHidden={!shown}
      importantForAccessibility={shown ? 'auto' : 'no-hide-descendants'}
      style={{ direction, display: shown ? 'flex' : 'none', gap: tokens['ki-wizard-step-gap'] }}
    >
      <View
        ref={title}
        collapsable={false}
        accessibilityRole="header"
        accessibilityLabel={label}
        accessible={!android}
        focusable={shown}
        screenReaderFocusable
        importantForAccessibility="yes"
      >
        <Text
          accessible={false}
          importantForAccessibility="no"
          style={{
            ...typography['title-2'],
            fontWeight: tokens['ki-typography-weight-body-semibold'],
            color: tokens['ki-text-high-em'],
          }}
        >
          {label}
        </Text>
      </View>
      {!!description && (
        <Text style={{ ...typography['body-1'], color: tokens['ki-text-med-em'] }}>
          {description}
        </Text>
      )}
      <FormSubmitRequest.Provider
        value={
          owner
            ? {
                target: form,
                submit: () => owner.submit(identity),
              }
            : null
        }
      >
        <KiForm
          chooseLabel={localized('chooseLabel', chooseLabel)}
          integerLabel={localized('integerLabel', integerLabel)}
          minLengthLabel={localized('minLengthLabel', minLengthLabel)}
          maxLengthLabel={localized('maxLengthLabel', maxLengthLabel)}
          schema={schema}
          showActions={false}
          formRef={form}
        >
          {children}
        </KiForm>
      </FormSubmitRequest.Provider>
    </View>
  );
}

canonicalGenUiViews.set(KiWizardStep, 'ki-wizard-step');
