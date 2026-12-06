import { jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import type { ReactElement, ReactNode } from 'react';
import { KiForm, useKiFormField } from '@kimen/react-native/ki-form';
import type { KiNativeFormController } from '@kimen/react-native/ki-form';
import { tokens as form } from '@kimen/react-native/theme/onmars/ki-form';
import { renderThemed } from './support.js';
import type { KimenThemeProviderProps, NativeComponentTag } from '@kimen/react-native/theme';
import { themeGroups } from './theme-support.js';
import { TextInput } from 'react-native';

async function mountAuthoredForm(
  children: ReactNode,
  groups: NonNullable<KimenThemeProviderProps['groups']>,
  actions?: ReactElement,
) {
  const submitted = jest.fn();
  const controller = { current: null as KiNativeFormController | null };
  await renderThemed(
    <KiForm formRef={controller} onKiSubmit={submitted} actions={actions}>
      {children}
    </KiForm>,
    { groups: [form, ...groups] },
  );
  if (!controller.current) throw new Error('Expected the mounted form controller');
  return { form: controller.current, onKiSubmit: submitted };
}

export async function renderAuthoredForm(
  children: ReactElement,
  groups: NonNullable<KimenThemeProviderProps['groups']>,
  actions?: ReactElement,
) {
  const { form, onKiSubmit: submitted } = await mountAuthoredForm(children, groups, actions);
  return {
    entries: () => form.getFormData(),
    submitted,
    submit: () => fireEvent.press(screen.getByRole('button', { name: 'Submit' })),
    reset: () => fireEvent.press(screen.getByRole('button', { name: 'Reset' })),
  };
}

export function AuthoredField({ name, value }: { name: string; value: string }) {
  const { submit } = useKiFormField({ name, value });
  return <TextInput accessibilityLabel={name} value={value} onSubmitEditing={submit} />;
}

export function renderPassiveForm(children: ReactNode, ...components: NativeComponentTag[]) {
  return mountAuthoredForm(
    children,
    themeGroups(
      'onmars',
      ...new Set<NativeComponentTag>([
        'ki-button',
        'ki-icon-button',
        'ki-icon',
        'ki-spinner',
        ...components,
      ]),
    ),
  );
}
