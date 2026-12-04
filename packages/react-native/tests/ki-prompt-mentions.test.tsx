// @native:ki-prompt-input
// @spec:116-ki-prompt-input
import { KiForm } from '@kimen/react-native/ki-form';
import type { KiNativeFormController } from '@kimen/react-native/ki-form';
import { KiPromptInput } from '@kimen/react-native/ki-prompt-input';
import type { KiPromptSuggestDetail } from '@kimen/react-native/ki-prompt-input';
import { tokens as form } from '@kimen/react-native/theme/onmars/ki-form';
import { tokens as prompt } from '@kimen/react-native/theme/onmars/ki-prompt-input';
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { createRef } from 'react';
import { renderNavigation } from './navigation-support.js';
import { action } from './overlay-support.js';

const label = 'Message Kimen Assistant';
const field = () => screen.getByLabelText(label);
const groups = [prompt, form];
const ana = { id: 'ana', label: 'Ana', kind: 'person' };
const suggestion = () => screen.getByRole('option', { name: 'Ana' });
const select = async (start: number, end = start) => {
  await fireEvent(field(), 'selectionChange', { nativeEvent: { selection: { start, end } } });
};

it('S26 dismisses stale results when the caret moves and disregards a late response', async () => {
  const requests = jest.fn<(detail: KiPromptSuggestDetail) => void>();
  await renderNavigation(<KiPromptInput label={label} onKiSuggest={requests} />, groups);
  await fireEvent.changeText(field(), 'Hello @an');
  const pending = requests.mock.calls[0]?.[0];
  expect(pending).toMatchObject({ trigger: '@', query: 'an' });
  await act(() => pending?.respond([ana]));
  expect(suggestion()).toBeOnTheScreen();
  await select(0);
  expect(screen.queryByRole('option', { name: 'Ana' })).toBeNull();
  await act(() => pending?.respond([ana]));
  expect(screen.queryByRole('option', { name: 'Ana' })).toBeNull();
  expect(field()).toHaveDisplayValue('Hello @an');
});

it('S28 removes the mention at the pre-edit caret and keeps an identical adjacent character', async () => {
  await renderNavigation(
    <KiPromptInput
      label={label}
      onKiSuggest={({ respond }) => {
        respond([ana]);
      }}
    />,
    groups,
  );
  await fireEvent.changeText(field(), '@an');
  await fireEvent.press(suggestion());
  await select(4);
  await fireEvent.changeText(field(), '@Anaa');
  await select(4);
  await fireEvent.changeText(field(), '@Ana');
  expect(field()).toHaveDisplayValue('a');
});

it('S31 collects plain text even when the composer holds a structured mention', async () => {
  const controller = createRef<KiNativeFormController>();
  const submit = jest.fn();
  await renderNavigation(
    <KiForm formRef={controller}>
      <KiPromptInput
        name="message"
        label={label}
        onKiSubmit={submit}
        onKiSuggest={({ respond }) => {
          respond([ana]);
        }}
      />
    </KiForm>,
    groups,
  );
  await fireEvent.changeText(field(), '@an');
  await fireEvent.press(suggestion());
  expect(await controller.current?.getFormData()).toEqual([['message', '@Ana']]);
  await fireEvent.press(action('Send'));
  expect(submit.mock.calls).toEqual([[{ text: '@Ana', files: [], tokens: [ana] }]]);
});
