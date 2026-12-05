import { KiForm, useKiFormField } from '@kimen/react-native/ki-form';
import type { KiNativeFormController } from '@kimen/react-native/ki-form';
import type { NativeComponentTag } from '@kimen/react-native/theme';
import { jest } from '@jest/globals';
import { createRef } from 'react';
import type { ReactNode } from 'react';
import { TextInput } from 'react-native';
import { renderThemed } from './support.js';
import { themeGroups } from './theme-support.js';

export function AuthoredField({ name, value }: { name: string; value: string }) {
  const { submit } = useKiFormField({ name, value });
  return <TextInput accessibilityLabel={name} value={value} onSubmitEditing={submit} />;
}

export async function renderAuthoredForm(children: ReactNode, ...components: NativeComponentTag[]) {
  const controller = createRef<KiNativeFormController>();
  const onKiSubmit = jest.fn();
  await renderThemed(
    <KiForm formRef={controller} onKiSubmit={onKiSubmit}>
      {children}
    </KiForm>,
    {
      groups: themeGroups(
        'onmars',
        ...new Set<NativeComponentTag>([
          'ki-form',
          'ki-button',
          'ki-icon-button',
          'ki-icon',
          'ki-spinner',
          ...components,
        ]),
      ),
    },
  );
  if (!controller.current) throw new Error('Expected the mounted form controller');
  return { form: controller.current, onKiSubmit };
}
