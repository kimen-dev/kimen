// @native:ki-combobox
// @spec:095-ki-combobox
// @spec:281-react-native-form-composites

import { renderAuthoredForm } from './authored-form-support.js';
import { increasedTheme } from './visual-contrast.fixture.js';
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen, within } from '@testing-library/react-native';
import { useState } from 'react';
import { Dimensions, I18nManager, Text, View } from 'react-native';
import { KiCombobox } from '@kimen/react-native/ki-combobox';
import { KiOption } from '@kimen/react-native/ki-option';
import { tokens as chip } from '@kimen/react-native/theme/onmars/ki-chip';
import { tokens } from '@kimen/react-native/theme/onmars/ki-combobox';
import { modal } from './overlay-support.js';
import { announce, first, hosts, renderThemed, state, styles, themed } from './support.js';

const groups = [tokens, chip];
const fieldSurface = () =>
  first(
    hosts('View').filter(
      (node) => styles(node).borderRadius === 10 && styles(node).borderWidth === 1,
    ),
  );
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

it('[095 S2] [095 S10] [281 S10] retains an echoed empty choice and clears it when the host assigns an empty array', async () => {
  const change = jest.fn();
  function Picker() {
    const [value, setValue] = useState<string | string[]>('acme');
    return (
      <View>
        <KiCombobox
          label="Company"
          value={value}
          onChange={(detail) => {
            change(detail);
            setValue(detail.value);
          }}
        >
          <KiOption value="acme">Acme</KiOption>
          <KiOption value="">No company</KiOption>
        </KiCombobox>
        <Text
          onPress={() => {
            setValue([]);
          }}
        >
          Clear company
        </Text>
      </View>
    );
  }
  await renderThemed(<Picker />, { groups });
  const field = () => screen.getByRole('combobox');
  await fireEvent(field(), 'focus');
  await fireEvent.press(screen.getByRole('option', { name: 'No company' }));
  expect(change.mock.calls).toEqual([[{ value: '' }]]);
  expect(field()).toHaveProp('value', 'No company');
  await fireEvent(field(), 'focus');
  expect(screen.getByRole('option', { name: 'No company', selected: true })).toBeOnTheScreen();
  await fireEvent(modal(), 'requestClose');
  await fireEvent.press(screen.getByText('Clear company'));
  expect(field()).toHaveProp('value', '');
  await fireEvent(field(), 'focus');
  expect(screen.getByRole('option', { name: 'No company', selected: false })).toBeOnTheScreen();
  expect(change).toHaveBeenCalledTimes(1);
});

it('[095 S2] [095 S9] [281 S9] clears a controlled empty string and restores an empty choice explicitly', async () => {
  const onChange = jest.fn();
  const picker = (value: string | string[]) => (
    <KiCombobox label="Company" value={value} onChange={onChange}>
      <KiOption value="acme">Acme</KiOption>
      <KiOption value="">No company</KiOption>
    </KiCombobox>
  );
  const view = await renderThemed(picker('acme'), { groups });
  const field = () => screen.getByRole('combobox');
  expect(field()).toHaveProp('value', 'Acme');
  await view.rerender(themed(picker(''), { groups }));
  expect(field()).toHaveProp('value', '');
  await view.rerender(themed(picker(['']), { groups }));
  expect(field()).toHaveProp('value', 'No company');
  await fireEvent(field(), 'focus');
  expect(screen.getByRole('option', { name: 'No company', selected: true })).toBeOnTheScreen();
  expect(onChange).not.toHaveBeenCalled();
});

it.each([false, true])(
  '[095 S2] [095 S10] [281 S10] keeps the old value during a delayed echo unless the host replaces it (%s)',
  async (replaced) => {
    const onChange = jest.fn();
    const picker = (value: string | string[] | undefined, saving = false) => (
      <>
        <KiCombobox label="Company" {...(value === undefined ? {} : { value })} onChange={onChange}>
          <KiOption value="acme">Acme</KiOption>
          <KiOption value="other">Other company</KiOption>
          <KiOption value="">No company</KiOption>
        </KiCombobox>
        {saving && <Text>Saving choice</Text>}
      </>
    );
    const rendered = await renderThemed(picker(['acme']), { groups });
    const field = () => screen.getByRole('combobox');
    await fireEvent(field(), 'focus');
    await fireEvent.press(screen.getByRole('option', { name: 'No company' }));
    expect(onChange.mock.calls).toEqual([[{ value: '' }]]);
    expect(field()).toHaveProp('value', 'Acme');
    await rendered.rerender(themed(picker(['acme'], true), { groups }));
    expect(screen.getByText('Saving choice')).toBeOnTheScreen();
    expect(field()).toHaveProp('value', 'Acme');
    if (replaced) {
      await rendered.rerender(themed(picker('other'), { groups }));
      expect(field()).toHaveProp('value', 'Other company');
    }
    await rendered.rerender(themed(picker(''), { groups }));
    expect(field()).toHaveProp('value', replaced ? '' : 'No company');
    await fireEvent(field(), 'focus');
    expect(
      screen.getByRole('option', { name: 'No company', selected: !replaced }),
    ).toBeOnTheScreen();
    await fireEvent(modal(), 'requestClose');
    if (!replaced) {
      await rendered.rerender(themed(picker(undefined), { groups }));
      expect(field()).toHaveProp('value', 'No company');
    }
    await rendered.rerender(themed(picker([]), { groups }));
    expect(field()).toHaveProp('value', '');
    expect(onChange.mock.calls).toEqual([[{ value: '' }]]);
  },
);

it('[095 S2] [095 S10] [281 S10] recovers an echoed empty choice after the roster reloads', async () => {
  const change = jest.fn();
  const picker = (value: string, loading = false) => (
    <KiCombobox label="Company" value={value} loading={loading} onChange={change}>
      {!loading && (
        <>
          <KiOption value="acme">Acme</KiOption>
          <KiOption value="">No company</KiOption>
        </>
      )}
    </KiCombobox>
  );
  const view = await renderThemed(picker('acme'), { groups });
  const field = () => screen.getByRole('combobox');
  await fireEvent(field(), 'focus');
  await fireEvent.press(screen.getByRole('option', { name: 'No company' }));
  await view.rerender(themed(picker('', true), { groups }));
  expect(field()).toHaveProp('value', '');
  await view.rerender(themed(picker(''), { groups }));
  expect(field()).toHaveProp('value', 'No company');
  await fireEvent(field(), 'focus');
  expect(screen.getByRole('option', { name: 'No company', selected: true })).toBeOnTheScreen();
  expect(change.mock.calls).toEqual([[{ value: '' }]]);
});

it('[095 S1] [095 S2] searches authored text through a custom caption and submits its value', async () => {
  const change = jest.fn();
  function Caption({ children }: { children: string }) {
    return <Text>{children}</Text>;
  }
  await renderThemed(
    <KiCombobox label="Company" onChange={change}>
      <KiOption value="company-001">
        <Caption>Acme Corporation</Caption>
      </KiOption>
    </KiCombobox>,
    { groups },
  );
  const field = () => screen.getByRole('combobox');
  await fireEvent.changeText(field(), 'Acme');
  await fireEvent.press(screen.getByRole('option', { name: 'Acme Corporation' }));
  expect(field()).toHaveProp('value', 'Acme Corporation');
  expect(change.mock.calls).toEqual([[{ value: 'company-001' }]]);
});

it('[095 S1] [095 S2] indexes a caption inside a passive native wrapper and submits its ID', async () => {
  const onChange = jest.fn();
  await renderThemed(
    <KiCombobox label="Company" onChange={onChange}>
      <KiOption value="company-001">
        <View>
          <Text>Acme</Text>
        </View>
      </KiOption>
    </KiCombobox>,
    { groups },
  );
  await fireEvent.changeText(screen.getByRole('combobox'), 'Acme');
  const row = screen.getByRole('option', { name: 'Acme' });
  expect(within(row).getByText('Acme')).toBeOnTheScreen();
  await fireEvent.press(row);
  expect(screen.getByRole('combobox')).toHaveProp('value', 'Acme');
  expect(onChange.mock.calls).toEqual([[{ value: 'company-001' }]]);
});

it('[095 S1] [095 S2] [281 S7] paints the authored caption in results and uses the label in the field', async () => {
  await renderThemed(
    <KiCombobox label="Company">
      <KiOption value="company-001" label="Acme Europe">
        <Text>Acme EU</Text>
      </KiOption>
    </KiCombobox>,
    { groups },
  );
  await fireEvent.changeText(screen.getByRole('combobox'), 'Europe');
  expect(within(screen.getByRole('option')).getByText('Acme EU')).toBeOnTheScreen();
  expect(screen.queryByText('Europe')).toBeNull();
  await fireEvent.changeText(editor(), 'Acme');
  const row = screen.getByRole('option', { name: 'Acme Europe' });
  const ink = tokens.select({ scheme: 'light', density: 'default' })['ki-combobox-match-fg'];
  expect(within(row).getByText('Acme EU')).toBeOnTheScreen();
  expect(within(row).getByText('Acme')).toHaveStyle({ color: ink });
  await fireEvent.press(row);
  expect(screen.getByRole('combobox')).toHaveProp('value', 'Acme Europe');
});

it('[095 S1] [095 S2] [095 S8] filters by the option label, speaks its accessible label and submits its ID', async () => {
  const onChange = jest.fn();
  await renderThemed(
    <KiCombobox label="Company" onChange={onChange}>
      <KiOption value="company-001" label="Acme" accessibilityLabel="Acme headquarters" />
    </KiCombobox>,
    { groups },
  );
  await fireEvent.changeText(screen.getByRole('combobox'), 'Acme');
  await fireEvent.press(screen.getByRole('option', { name: 'Acme headquarters' }));
  expect(screen.getByRole('combobox')).toHaveProp('value', 'Acme');
  expect(onChange.mock.calls).toEqual([[{ value: 'company-001' }]]);
});

it.each([
  { kind: 'string', children: 'Globex' },
  {
    kind: 'nested Text and iterable',
    children: (
      <Text>
        G<Text>{new Set(['lo', 'b'])}</Text>ex
      </Text>
    ),
  },
])('[095 S1] paints the matching run in a plain $kind caption', async ({ children }) => {
  await renderThemed(
    <KiCombobox label="Company">
      <KiOption>{children}</KiOption>
    </KiCombobox>,
    { groups },
  );
  await fireEvent.changeText(screen.getByRole('combobox'), 'lob');
  const row = screen.getByRole('option', { name: 'Globex' });
  const matchInk = tokens.select({ scheme: 'light', density: 'default' })['ki-combobox-match-fg'];
  expect(within(row).getByText('lob')).toHaveStyle({ color: matchInk });
});

it('[095 S1] [095 S2] [095 S5] [095 S6] [095 S8] [095 S23] filters, announces count, and commits a result once', async () => {
  const spoken = announce();
  const change = jest.fn();
  const input = jest.fn();
  const commitInput = jest.fn();
  await renderThemed(
    <KiCombobox label="City" onKiInput={input} onInput={commitInput} onChange={change}>
      {options}
    </KiCombobox>,
    { groups },
  );
  await fireEvent.changeText(screen.getByRole('combobox'), 'rom');
  expect(input).toHaveBeenCalledWith({ value: 'rom' });
  expect(screen.queryByRole('option', { name: 'Paris' })).toBeNull();
  expect(spoken).toHaveBeenCalledWith('1 result', { queue: true });
  await fireEvent(screen.getByRole('option', { name: 'Rome' }), 'accessibilityTap');
  expect(commitInput.mock.calls).toEqual([[{ value: 'ro' }]]);
  expect(change).toHaveBeenCalledTimes(1);
  expect(change).toHaveBeenCalledWith({ value: 'ro' });
  expect(screen.getByRole('combobox').props.value).toBe('Rome');
  await fireEvent(screen.getByRole('combobox'), 'focus');
  expect(screen.getByRole('option', { name: 'Barcelona' }).props.focusable).toBe(false);
  await fireEvent(modal(), 'requestClose');
  expect(screen.getByRole('combobox').props.value).toBe('Rome');
});

it('[095 S3] [095 S9] [095 S17] provides separately named touch-sized removal for free values', async () => {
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

it('[095 S7] [095 S9] keeps replacement characters literal in a chip removal name', async () => {
  const change = jest.fn();
  await renderThemed(
    <KiCombobox label="Company" multiple value={['invoice']} onChange={change}>
      <KiOption value="invoice">{'Invoice $&'}</KiOption>
    </KiCombobox>,
    { groups },
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Remove Invoice $&' }));
  expect(change.mock.calls).toEqual([[{ value: [] }]]);
});

it('[095 S8] names a hidden-caption result without speaking the caption', async () => {
  const change = jest.fn();
  await renderThemed(
    <KiCombobox label="Company" onChange={change}>
      <KiOption value="company-001">
        <Text accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          Internal name
        </Text>
      </KiOption>
    </KiCombobox>,
    { groups },
  );
  await fireEvent(screen.getByRole('combobox'), 'focus');
  await fireEvent.press(screen.getByRole('option', { name: 'Company 1' }));
  expect(change.mock.calls).toEqual([[{ value: 'company-001' }]]);
});

it('[095 S2] [095 S8] preserves a custom result with an explicit spoken label', async () => {
  const change = jest.fn();
  function CompanyCaption() {
    return <Text>Acme Corporation</Text>;
  }
  await renderThemed(
    <KiCombobox label="Company" onChange={change}>
      <KiOption value="company-001" accessibilityLabel="Acme headquarters">
        <CompanyCaption />
      </KiOption>
    </KiCombobox>,
    { groups },
  );
  await fireEvent(screen.getByRole('combobox'), 'focus');
  await fireEvent.changeText(editor(), 'company');
  const row = screen.getByRole('option', { name: 'Acme headquarters' });
  expect(within(row).getByText('Acme Corporation')).toBeOnTheScreen();
  await fireEvent.press(row);
  expect(change.mock.calls).toEqual([[{ value: 'company-001' }]]);
  expect(screen.getByDisplayValue('company-001')).toBeOnTheScreen();
});

it('[095 S2] [095 S8] displays and names the value when an undeclared caption renders nothing', async () => {
  const change = jest.fn();
  function ConditionalCaption() {
    return null;
  }
  await renderThemed(
    <KiCombobox label="Company" onChange={change}>
      <KiOption value="company-001">
        <ConditionalCaption />
      </KiOption>
    </KiCombobox>,
    { groups },
  );
  await fireEvent(screen.getByRole('combobox'), 'focus');
  const row = screen.getByRole('option', { name: 'company-001' });
  expect(within(row).getByText('company-001')).toBeOnTheScreen();
  await fireEvent.press(row);
  expect(change.mock.calls).toEqual([[{ value: 'company-001' }]]);
});

it('[095 S7] [095 S9] distinguishes removal actions when two option captions are hidden from speech', async () => {
  const change = jest.fn();
  await renderThemed(
    <KiCombobox label="Company" multiple value={['acme', 'globex']} onChange={change}>
      <KiOption value="acme">
        <Text accessibilityElementsHidden>Acme</Text>
      </KiOption>
      <KiOption value="globex">
        <Text accessibilityElementsHidden>Globex</Text>
      </KiOption>
    </KiCombobox>,
    { groups },
  );
  expect(screen.getByRole('button', { name: 'Remove Acme' })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Remove Globex' }));
  expect(change.mock.calls).toEqual([[{ value: ['acme'] }]]);
});

it('[095 S7] [095 S9] uses distinct values when selected captions would name removal actions alike', async () => {
  const change = jest.fn();
  await renderThemed(
    <KiCombobox label="Company" multiple value={['acme-001', 'acme-002']} onChange={change}>
      <KiOption value="acme-001">
        <Text accessibilityElementsHidden>Acme</Text>
      </KiOption>
      <KiOption value="acme-002">
        <Text accessibilityElementsHidden>Acme</Text>
      </KiOption>
    </KiCombobox>,
    { groups },
  );
  expect(screen.getByRole('button', { name: 'Remove acme-001' })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Remove acme-002' }));
  expect(change.mock.calls).toEqual([[{ value: ['acme-001'] }]]);
});

it('[095 S4] [095 S13] [095 S14] [095 S15] [095 S16] loading replaces options and follows themed RTL surfaces', async () => {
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

it('[095 S6] retires a queued editor change and option activation when closing', async () => {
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

it('[095 S5] lets the platform activate a result without committing on typing, Return or focus', async () => {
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

it('[095 S6] stays closed after an open combobox is disabled then re-enabled', async () => {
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

it('[095 S7] Backspace removes only the last chip from an empty query and keeps the editor open', async () => {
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

it('[095 S10] [095 S11] [095 S12] submits committed choices under one name and resets without accepting the query', async () => {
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

it('[095 S14] gives only the focused choice a visible outline in increased contrast', async () => {
  await renderThemed(<KiCombobox label="City">{options}</KiCombobox>, {
    groups,
    theme: increasedTheme,
  });
  await fireEvent(screen.getByRole('combobox'), 'focus');
  const rome = screen.getByRole('option', { name: 'Rome' });
  await fireEvent(rome, 'focus');
  const palette = increasedTheme().tokens;
  expect(styles(rome).outlineWidth).toBe(palette['ki-focus-ring-width']);
  expect(styles(rome).outlineColor).toBe(palette['ki-focus-ring-color']);
  await fireEvent(rome, 'blur');
  expect(styles(rome).outlineColor).toBeUndefined();
});

it('[095 S24] keeps the selected tint while another native option has focus', async () => {
  await renderThemed(
    <KiCombobox label="Cities" value={['ro']} multiple>
      {options}
    </KiCombobox>,
    { groups },
  );
  await fireEvent(screen.getByRole('combobox'), 'focus');
  const selected = screen.getByRole('option', { name: 'Rome', selected: true });
  const other = screen.getByRole('option', { name: 'Paris' });
  await fireEvent(other, 'focus');
  const tint = styles(selected).backgroundColor;
  const expected = tokens.select({ scheme: 'light', density: 'default' })[
    'ki-combobox-option-selected-bg'
  ];
  expect(tint).toBe(expected);
  expect(tint).not.toBe(styles(other).backgroundColor);
});

it('[095 S26] hides the label from view and keeps it as the field name', async () => {
  await renderThemed(
    <KiCombobox label="Assignee" labelHidden>
      {options}
    </KiCombobox>,
    { groups },
  );
  expect(screen.queryByText('Assignee')).toBeNull();
  expect(screen.getByRole('combobox', { name: 'Assignee' })).toBeOnTheScreen();
});

it('[095 S17] contains selected tags and the editor inside one field outline', async () => {
  await renderThemed(
    <KiCombobox label="Labels" multiple value={['ro', 'pa']}>
      {options}
    </KiCombobox>,
    { groups, scheme: 'light' },
  );
  const shell = fieldSurface();
  const field = screen.getByRole('combobox', { name: 'Labels' });
  expect(shell.children).toContain(field);
  expect(within(shell).getByRole('button', { name: 'Remove Rome' })).toBeOnTheScreen();
  expect(styles(field).borderWidth).toBeUndefined();
  expect(styles(shell).flexWrap).toBe('wrap');
});

it('[095 S13] paints the active placeholder with supporting ink and the disabled field with disabled roles', async () => {
  const view = await renderThemed(
    <KiCombobox label="Country" placeholder="Search countries">
      {options}
    </KiCombobox>,
    { groups, scheme: 'light' },
  );
  const field = () => screen.getByRole('combobox', { name: 'Country' });
  expect(field()).toHaveProp('placeholderTextColor', '#5e5953');
  const enabled = styles(fieldSurface());
  await view.rerender(
    themed(
      <KiCombobox label="Country" placeholder="Search countries" disabled>
        {options}
      </KiCombobox>,
      { groups, scheme: 'light' },
    ),
  );
  expect(field()).toHaveProp('editable', false);
  expect(styles(fieldSurface()).backgroundColor).not.toBe(enabled.backgroundColor);
  expect(styles(fieldSurface()).borderColor).not.toBe(enabled.borderColor);
  expect(styles(screen.getByText('Country')).color).toBe(styles(field()).color);
});

it('[095 S13] [095 S17] reserves enough editor height for 200% text', async () => {
  const window = Dimensions.get('window');
  Dimensions.set({ window: { ...window, fontScale: 2 }, screen: { ...window, fontScale: 2 } });
  try {
    await renderThemed(<KiCombobox label="Labels" placeholder="Add a label" />, { groups });
    expect(styles(screen.getByRole('combobox')).minHeight).toBeGreaterThanOrEqual(48);
    expect(styles(screen.getByRole('combobox')).flexBasis).toBe('100%');
  } finally {
    Dimensions.set({ window, screen: window });
  }
});

it.each(['requestClose', 'submit'])(
  '[095 S11] empties a single choice whose text was deleted, leaving by %s',
  async (leave) => {
    const change = jest.fn();
    await renderThemed(
      <KiCombobox label="City" defaultValue="ro" onChange={change}>
        {options}
      </KiCombobox>,
      { groups },
    );
    await fireEvent(screen.getByRole('combobox'), 'focus');
    await fireEvent.changeText(editor(), '');
    if (leave === 'submit') await fireEvent(editor(), 'submitEditing');
    else await fireEvent(modal(), 'requestClose');
    expect(change.mock.calls).toEqual([[{ value: '' }]]);
    expect(screen.getByRole('combobox')).toHaveProp('value', '');
  },
);

it('[095 S1] finds a label whose accents the query omits', async () => {
  await renderThemed(
    <KiCombobox label="City">
      <KiOption value="agp">Málaga</KiOption>
    </KiCombobox>,
    { groups },
  );
  await fireEvent(screen.getByRole('combobox'), 'focus');
  await fireEvent.changeText(editor(), 'malaga');
  expect(screen.getByRole('option', { name: 'Málaga' })).toBeOnTheScreen();
});
