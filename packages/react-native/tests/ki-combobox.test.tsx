// @native:ki-combobox
// @spec:095-ki-combobox

import { renderAuthoredForm } from './authored-form-support.js';
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { I18nManager } from 'react-native';
import { KiCombobox } from '@kimen/react-native/ki-combobox';
import { KiOption } from '@kimen/react-native/ki-option';
import { tokens as chip } from '@kimen/react-native/theme/onmars/ki-chip';
import { tokens } from '@kimen/react-native/theme/onmars/ki-combobox';
import { modal } from './overlay-support.js';
import { announce, hosts, renderThemed, state, styles, themed } from './support.js';

const groups = [tokens, chip];
const options = [
  <KiOption key="r" value="ro">
    Rome
  </KiOption>,
  <KiOption key="p" value="pa">
    Paris
  </KiOption>,
  <KiOption key="b" value="ba" disabled>
    Barcelona
  </KiOption>,
];
const editor = () => {
  const input = screen.getAllByRole('combobox').find((row) => row.props.autoFocus === true);
  if (!input) throw new Error('Missing modal editor');
  return input;
};

it('S1 S2 S5 S6 S8 filters, announces count, and commits a result once', async () => {
  const spoken = announce();
  const change = jest.fn();
  const input = jest.fn();
  await renderThemed(
    <KiCombobox label="City" onKiInput={input} onChange={change}>
      {options}
    </KiCombobox>,
    { groups },
  );
  await fireEvent.changeText(screen.getByRole('combobox'), 'rom');
  expect(input).toHaveBeenCalledWith({ value: 'rom' });
  expect(screen.queryByRole('option', { name: 'Paris' })).toBeNull();
  expect(spoken).toHaveBeenCalledWith('1 result', { queue: true });
  await fireEvent(screen.getByRole('option', { name: 'Rome' }), 'accessibilityTap');
  expect(change).toHaveBeenCalledTimes(1);
  expect(change).toHaveBeenCalledWith({ value: 'ro' });
  expect(screen.getByRole('combobox').props.value).toBe('Rome');
  await fireEvent(screen.getByRole('combobox'), 'focus');
  expect(screen.getByRole('option', { name: 'Barcelona' }).props.focusable).toBe(false);
  await fireEvent(modal(), 'requestClose');
  expect(screen.getByRole('combobox').props.value).toBe('Rome');
});

it('S3 S9 S17 provides separately named touch-sized removal for free values', async () => {
  const change = jest.fn();
  await renderThemed(
    <KiCombobox label="Cities" allowCustom multiple onChange={change}>
      {options}
    </KiCombobox>,
    { groups },
  );
  await fireEvent.changeText(screen.getByRole('combobox'), 'Porto');
  await fireEvent.press(screen.getByRole('option', { name: 'Add “Porto”' }));
  expect(change).toHaveBeenLastCalledWith({ value: ['Porto'] });
  const remove = screen.getByRole('button', { name: 'Remove Porto' });
  expect(styles(remove)).toMatchObject({ minWidth: 44, minHeight: 44 });
  await fireEvent.press(remove);
  expect(change).toHaveBeenLastCalledWith({ value: [] });
});

it('S4 S13 S14 S15 S16 loading replaces options and follows themed RTL surfaces', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  const component = (loading: boolean) => (
    <KiCombobox label="City" loading={loading}>
      {options}
    </KiCombobox>
  );
  const settings = { groups, tokens: { 'ki-combobox-listbox-bg': '#123456' } };
  const rendered = await renderThemed(component(true), settings);
  await fireEvent.changeText(screen.getByRole('combobox'), 'rom');
  expect(screen.getByText('Loading results')).toBeTruthy();
  expect(screen.queryByRole('option')).toBeNull();
  await rendered.rerender(themed(component(false), settings));
  expect(screen.getByRole('option', { name: 'Rome' })).toBeTruthy();
  expect(editor().props.accessibilityHint).toContain('1 result');
  expect(hosts('View').map(styles)).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ direction: 'rtl' }),
      expect.objectContaining({ backgroundColor: '#123456' }),
    ]),
  );
});

it('S6 retires a queued editor change and option activation when closing', async () => {
  const change = jest.fn();
  const input = jest.fn();
  await renderThemed(
    <KiCombobox label="City" onKiInput={input} onChange={change}>
      {options}
    </KiCombobox>,
    { groups },
  );
  await fireEvent(screen.getByRole('combobox'), 'focus');
  const edit = editor().props.onChangeText as (text: string) => void;
  const activate = screen.getByRole('option', { name: 'Rome' }).props
    .onAccessibilityTap as () => void;
  const close = modal().props.onRequestClose as () => void;
  await act(() => {
    close();
    edit('rom');
    activate();
  });
  expect(input).not.toHaveBeenCalled();
  expect(change).not.toHaveBeenCalled();
  expect(screen.queryByRole('option')).toBeNull();
});

it('S5 lets the platform activate a result without committing on typing, Return or focus', async () => {
  const change = jest.fn();
  const input = jest.fn();
  await renderThemed(
    <KiCombobox label="City" onKiInput={input} onChange={change}>
      {options}
    </KiCombobox>,
    { groups },
  );
  await fireEvent(screen.getByRole('combobox'), 'focus');
  await fireEvent.changeText(editor(), 'Par');
  expect(input).toHaveBeenCalledWith({ value: 'Par' });
  expect(change).not.toHaveBeenCalled();
  await fireEvent(editor(), 'submitEditing');
  expect(change).not.toHaveBeenCalled();
  const paris = screen.getByRole('option', { name: 'Paris' });
  await fireEvent(paris, 'focus');
  expect(change).not.toHaveBeenCalled();
  await fireEvent(paris, 'accessibilityTap');
  expect(change.mock.calls).toEqual([[{ value: 'pa' }]]);
});

it('S6 stays closed after an open combobox is disabled then re-enabled', async () => {
  const component = (disabled: boolean) => (
    <KiCombobox disabled={disabled} label="City">
      {options}
    </KiCombobox>
  );
  const view = await renderThemed(component(false), { groups });
  await fireEvent.changeText(screen.getByRole('combobox'), 'Par');
  expect(screen.getByRole('option', { name: 'Paris' })).toBeTruthy();
  await view.rerender(themed(component(true), { groups }));
  expect(screen.queryByRole('option')).toBeNull();
  await view.rerender(themed(component(false), { groups }));
  expect(screen.queryByRole('option')).toBeNull();
  await fireEvent(screen.getByRole('combobox'), 'focus');
  expect(screen.getByRole('option', { name: 'Rome' })).toBeTruthy();
});

it('S7 Backspace removes only the last chip from an empty query and keeps the editor open', async () => {
  const change = jest.fn();
  await renderThemed(
    <KiCombobox label="Cities" multiple onChange={change}>
      {options}
    </KiCombobox>,
    { groups },
  );
  await fireEvent(screen.getByRole('combobox'), 'focus');
  await fireEvent.press(screen.getByRole('option', { name: 'Rome' }));
  await fireEvent.press(screen.getByRole('option', { name: 'Paris' }));
  change.mockClear();
  const input = editor();
  const backspace = { nativeEvent: { key: 'Backspace' } };
  await fireEvent.changeText(input, 'x');
  await fireEvent(input, 'keyPress', backspace);
  expect(change).not.toHaveBeenCalled();
  await fireEvent.changeText(input, '');
  await fireEvent(input, 'keyPress', backspace);
  expect(change.mock.calls).toEqual([[{ value: ['ro'] }]]);
  expect(editor()).toBe(input);
  expect(state(editor()).expanded).toBe(true);
});

it('S10 S11 S12 submits committed choices under one name and resets without accepting the query', async () => {
  const form = await renderAuthoredForm(
    <KiCombobox name="city" label="Cities" multiple required errorText="Choose a city">
      {options}
    </KiCombobox>,
    groups,
  );
  await fireEvent.changeText(screen.getByRole('combobox'), 'Uncommitted');
  await fireEvent(modal(), 'requestClose');
  await form.submit();
  expect(form.submitted).not.toHaveBeenCalled();
  await fireEvent(screen.getByRole('combobox'), 'focus');
  await fireEvent.press(screen.getByRole('option', { name: 'Rome' }));
  await fireEvent.press(screen.getByRole('option', { name: 'Paris' }));
  await fireEvent(modal(), 'requestClose');
  await form.submit();
  expect(form.submitted).toHaveBeenCalledWith({ values: { city: ['ro', 'pa'] } });
  await form.reset();
  expect(await form.entries()).toEqual([]);
});
