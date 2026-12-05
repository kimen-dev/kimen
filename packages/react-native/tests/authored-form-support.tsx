import { jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { KiForm } from '@kimen/react-native/ki-form';
import type { KiNativeFormController } from '@kimen/react-native/ki-form';
import { tokens as form } from '@kimen/react-native/theme/onmars/ki-form';
import { renderThemed } from './support.js';
import type { KimenThemeProviderProps } from '@kimen/react-native/theme';

export async function renderAuthoredForm(
  children: ReactElement,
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
  return {
    entries: () => controller.current?.getFormData(),
    submitted,
    submit: () => fireEvent.press(screen.getByRole('button', { name: 'Submit' })),
    reset: () => fireEvent.press(screen.getByRole('button', { name: 'Reset' })),
  };
}
