// @native:ki-checkbox
// @spec:006-ki-checkbox
// @spec:280-react-native-forms

import { KiFormFieldset } from '@kimen/react-native/ki-form';
import { renderAuthoredForm } from './authored-form-support.js';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { I18nManager, Pressable, Text } from 'react-native';

import { KiCheckbox } from '@kimen/react-native/ki-checkbox';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { tokens } from '@kimen/react-native/theme/onmars/ki-checkbox';
import { selectNativeTheme as material } from '@kimen/react-native/theme/material3';
import { tokens as materialTokens } from '@kimen/react-native/theme/material3/ki-checkbox';
import { fields, renderFields } from './fields-support.js';
import { first, hosts, state, styles } from './support.js';

it.each([false, true])(
  '[006 S1] [006 S3] [006 S19] [006 S20] [006 S7] [006 S8] resolves a mixed choice from checked=%s',
  async (initial) => {
    const change = jest.fn();
    function Example() {
      const [checked, setChecked] = useState(initial);
      const [mixed, setMixed] = useState(true);
      return (
        <KiCheckbox
          checked={checked}
          indeterminate={mixed}
          onChange={(detail) => {
            setChecked(detail.checked);
            setMixed(false);
            change(detail);
          }}
        >
          <Text>Europe</Text>
        </KiCheckbox>
      );
    }
    await renderFields(<Example />, [tokens]);
    expect(state(screen.getByRole('checkbox', { name: 'Europe' })).checked).toBe('mixed');
    await fireEvent.press(screen.getByText('Europe'));
    expect(state(screen.getByRole('checkbox')).checked).toBe(!initial);
    expect(change).toHaveBeenCalledTimes(1);
    expect(change).toHaveBeenCalledWith({ checked: !initial });
  },
);

it('[006 S2] [006 S5] [006 S6] [006 S9] guards disabled activation and enables the platform focus path', async () => {
  const change = jest.fn();
  const view = await renderFields(
    <KiCheckbox disabled onChange={change}>
      Europe
    </KiCheckbox>,
    [tokens],
  );
  const option = () => screen.getByRole('checkbox', { name: 'Europe' });
  expect(state(option()).disabled).toBe(true);
  expect(option().props.focusable).toBe(false);
  await fireEvent(option(), 'accessibilityTap');
  expect(change).not.toHaveBeenCalled();
  await view.rerender(fields(<KiCheckbox onChange={change}>Europe</KiCheckbox>, [tokens]));
  expect(option().props.focusable).toBe(true);
  await fireEvent(option(), 'accessibilityTap');
  expect(change).toHaveBeenCalledWith({ checked: true });
});

it('[006 S16] [006 S17] [006 S18] [006 S21] [006 S27] [006 S28] keeps an unlabeled visual target compact and follows native themes', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  const control = <KiCheckbox accessibilityLabel="Europe" checked />;
  const view = await renderFields(control, [tokens], { scheme: 'light' });
  const box = () => first(hosts('View').filter((node) => styles(node).borderRadius !== undefined));
  expect(styles(screen.getByRole('checkbox'))).toMatchObject({ direction: 'rtl', minHeight: 44 });
  const daylight = styles(box()).backgroundColor;
  await view.rerender(
    fields(control, [tokens], {
      scheme: 'dark',
      theme: (options) => selectNativeTheme({ ...options, reducedMotion: true }),
    }),
  );
  expect(styles(box()).backgroundColor).not.toBe(daylight);
  expect(styles(box()).transform).toBeUndefined();
  await view.rerender(fields(control, [materialTokens], { theme: material, scheme: 'light' }));
  expect(styles(box()).backgroundColor).not.toBe(daylight);
  expect(screen.queryByText('Europe')).toBeNull();
});

it('[006 S29] retains mixed state through a rejected request and an accepted retry', async () => {
  const activate = jest.fn();
  const change = jest.fn();
  const example = (checked: boolean, indeterminate: boolean) => (
    <KiCheckbox
      controlled
      checked={checked}
      indeterminate={indeterminate}
      onKiActivate={activate}
      onChange={change}
    >
      Europe
    </KiCheckbox>
  );
  const view = await renderFields(example(false, true), [tokens]);
  const option = () => screen.getByRole('checkbox', { name: 'Europe' });

  await fireEvent.press(option());
  expect(state(option()).checked).toBe('mixed');
  await view.rerender(fields(example(false, true), [tokens]));
  await fireEvent(option(), 'accessibilityTap');
  expect(state(option()).checked).toBe('mixed');

  await view.rerender(fields(example(true, false), [tokens]));
  expect(state(option()).checked).toBe(true);
  expect(activate.mock.calls).toEqual([
    [{ current: false, proposed: true }],
    [{ current: false, proposed: true }],
  ]);
  expect(change).not.toHaveBeenCalled();
});

it('[006 S1] [280 S1] emits input once before change on each guarded activation', async () => {
  const order: string[] = [];
  const input = jest.fn(() => {
    order.push('input');
  });
  const change = jest.fn(() => {
    order.push('change');
  });
  const callbacks = { onInput: input, onChange: change };
  await renderFields(
    <>
      <KiCheckbox {...callbacks} checked={false}>
        Alerts
      </KiCheckbox>
      <KiCheckbox {...callbacks} disabled>
        Disabled alerts
      </KiCheckbox>
    </>,
    [tokens],
  );
  const field = screen.getByRole('checkbox', { name: 'Alerts' });
  await fireEvent.press(field);
  await fireEvent(field, 'accessibilityTap');
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Disabled alerts' }));
  expect(input.mock.calls).toEqual([[{ checked: true }], [{ checked: true }]]);
  expect(change.mock.calls).toEqual(input.mock.calls);

  expect(order).toEqual(['input', 'change', 'input', 'change']);
});

it('[006 S10] [006 S11] [006 S12] [006 S13] [006 S14] validates and resets an authored checkbox independently of its mixed presentation', async () => {
  const named = { name: 'consent', defaultChecked: true };
  const form = await renderAuthoredForm(
    <KiCheckbox {...named} required value="agreed" indeterminate errorText="Consent required">
      Consent
    </KiCheckbox>,
    [tokens],
  );
  expect(await form.entries()).toEqual([['consent', 'agreed']]);
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Consent' }));
  expect(await form.entries()).toEqual([]);
  await form.submit();
  expect(form.submitted).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Consent: Consent required' })).toBeTruthy();
  await form.reset();
  await form.submit();
  expect(form.submitted).toHaveBeenCalledWith({ values: { consent: 'agreed' } });
});

it('[006 S15] inherits disabled fieldset state and contributes no form entry', async () => {
  const form = await renderAuthoredForm(
    <KiFormFieldset disabled>
      <KiCheckbox {...{ name: 'choice' }} checked required>
        Choice
      </KiCheckbox>
    </KiFormFieldset>,
    [tokens],
  );
  expect(state(screen.getByRole('checkbox', { name: 'Choice' })).disabled).toBe(true);
  await form.submit();
  expect(form.submitted).toHaveBeenCalledWith({ values: {} });
});

it('[006 S5] [006 S26] [280 S5] exposes a separate label Copy action and keeps activation on the row', async () => {
  const copy = jest.fn();
  const select = jest.fn();
  await renderFields(
    <KiCheckbox
      onChange={select}
      copyAction={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Copy Primary"
          onPress={() => copy('Primary')}
        />
      }
    >
      Primary
    </KiCheckbox>,
    [tokens],
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Copy Primary' }));
  expect(copy.mock.calls).toEqual([['Primary']]);
  expect(select).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Primary' }));
  expect(select).toHaveBeenCalledTimes(1);
  expect(copy).toHaveBeenCalledTimes(1);
});

it('[006 S25] two label activations return to unchecked and keep the label nonselectable', async () => {
  function Preferences() {
    const [checked, setChecked] = useState(false);
    return (
      <KiCheckbox
        checked={checked}
        onChange={(value) => {
          setChecked(value.checked);
        }}
      >
        Europe
      </KiCheckbox>
    );
  }
  await renderFields(<Preferences />, [tokens]);
  const option = () => screen.getByRole('checkbox', { name: 'Europe' });
  const label = () => screen.getByText('Europe');
  await fireEvent.press(label());
  expect(state(option()).checked).toBe(true);
  await fireEvent.press(label());
  expect(state(option()).checked).toBe(false);
  expect(label().props.selectable).not.toBe(true);
});

it('[006 S7] includes an authored optional hint in the explicit checkbox name', async () => {
  await renderFields(
    <KiCheckbox
      accessibilityLabel="Email permission"
      labelHint="(optional)"
      helpText="Updates by email"
    >
      Email
    </KiCheckbox>,
    [tokens],
  );
  expect(screen.getByRole('checkbox', { name: 'Email permission (optional)' })).toHaveProp(
    'accessibilityHint',
    'Updates by email',
  );
});

it('[006 S14] paints an error with a decorative inaccessible danger glyph', async () => {
  await renderFields(<KiCheckbox customError="Consent required">Consent</KiCheckbox>, [tokens]);
  expect(screen.getByText('Consent required')).toBeOnTheScreen();
  const glyph = first(hosts('RNSVGSvgView'));
  expect(glyph.props.importantForAccessibility).toBe('no-hide-descendants');
});

it('[006 S16] keeps disabled choice label readable and insets the checked mark', async () => {
  await renderFields(
    <KiCheckbox checked disabled>
      Fax
    </KiCheckbox>,
    [tokens],
    { scheme: 'light' },
  );
  expect(styles(screen.getByText('Fax')).color).toBe('#181613');
  const mark = first(hosts('RNSVGSvgView'));
  expect(Number(mark.props.bbWidth)).toBe(16);
  expect(Number(mark.props.bbHeight)).toBe(16);
  expect(Number(first(hosts('RNSVGGroup')).props.strokeWidth)).toBe(2);
});
