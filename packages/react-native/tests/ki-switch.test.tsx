// @native:ki-switch
// @spec:008-ki-switch
// @spec:280-react-native-forms

import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { I18nManager, Pressable } from 'react-native';

import { KiSwitch } from '@kimen/react-native/ki-switch';
import { tokens } from '@kimen/react-native/theme/onmars/ki-switch';
import { selectNativeTheme as material } from '@kimen/react-native/theme/material3';
import { tokens as materialTokens } from '@kimen/react-native/theme/material3/ki-switch';
import { fields, renderFields } from './fields-support.js';
import { first, hosts, paint, state, styles } from './support.js';

const control = () => screen.getByRole('switch', { name: 'Email notifications' });

it('S1 S2 S6 S7 S8 S17 activates on its label and accessibility path', async () => {
  const change = jest.fn();
  function Settings() {
    const [checked, setChecked] = useState(false);
    return (
      <KiSwitch
        checked={checked}
        onChange={(detail) => {
          setChecked(detail.checked);
          change(detail);
        }}
      >
        Email notifications
      </KiSwitch>
    );
  }
  await renderFields(<Settings />, [tokens]);
  expect(state(control()).checked).toBe(false);
  await fireEvent.press(screen.getByText('Email notifications'));
  expect(state(control()).checked).toBe(true);
  await fireEvent(control(), 'accessibilityTap');
  expect(state(control()).checked).toBe(false);
  expect(change.mock.calls).toEqual([[{ checked: true }], [{ checked: false }]]);
});

it('S3 S5 S9 S20 disables activation and focus without removing the name', async () => {
  const change = jest.fn();
  const view = await renderFields(
    <KiSwitch disabled onChange={change}>
      Email notifications
    </KiSwitch>,
    [tokens],
  );
  expect(state(control()).disabled).toBe(true);
  expect(control()).toHaveProp('focusable', false);
  await fireEvent(control(), 'accessibilityTap');
  expect(change).not.toHaveBeenCalled();
  await view.rerender(fields(<KiSwitch onChange={change}>Email notifications</KiSwitch>, [tokens]));
  expect(control()).toHaveProp('focusable', true);
  await fireEvent(control(), 'focus');
  expect(hosts('View').some((node) => Number(styles(node).outlineWidth) > 0)).toBe(true);
});

it('S14 S15 S16 S19 S23 S24 S26 S30 applies scheme, theme and glyph overrides to the thumb', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  const example = (
    <KiSwitch checked size="xl">
      Email notifications
    </KiSwitch>
  );
  const view = await renderFields(example, [tokens], {
    scheme: 'light',
    tokens: { 'ki-switch-glyph-checked': '#123456' },
  });
  const track = () =>
    first(hosts('View').filter((node) => styles(node).justifyContent === 'flex-end'));
  const daylight = styles(track()).backgroundColor;
  expect(styles(control()).direction).toBe('rtl');
  expect(hosts('RNSVGGroup').some((node) => paint(node.props.stroke) === paint('#123456'))).toBe(
    true,
  );
  expect(hosts('View').some((node) => styles(node).boxShadow !== undefined)).toBe(true);
  await view.rerender(
    fields(example, [tokens], {
      scheme: 'dark',
      theme: (options) => material({ ...options, reducedMotion: true }),
      groups: [materialTokens],
      tokens: { 'ki-switch-glyph-checked': 'transparent' },
    }),
  );
  expect(styles(track()).backgroundColor).not.toBe(daylight);
  expect(hosts('RNSVGPath')).toHaveLength(0);
  expect(styles(track()).transform).toBeUndefined();
  expect(styles(screen.getByText('Email notifications')).fontSize).toBeGreaterThan(0);
});

it('S28 S29 S33 S34 S35 keeps the trailing value separate and hides an empty visual label', async () => {
  const view = await renderFields(
    <KiSwitch end="On" customError="Connection failed" helpText="Settings help">
      Email notifications
    </KiSwitch>,
    [tokens],
  );
  expect(control()).toHaveProp('accessibilityHint', 'Connection failed');
  expect(screen.getByText('On')).toBeOnTheScreen();
  expect(screen.queryByText('Settings help')).toBeNull();
  await view.rerender(fields(<KiSwitch accessibilityLabel="Email notifications" />, [tokens]));
  expect(control()).toBeOnTheScreen();
  expect(styles(control()).minHeight).toBeGreaterThanOrEqual(44);
  expect(screen.queryByText('Email notifications')).toBeNull();
});

it('S5 S32 exposes a separate label Copy action and keeps activation on the row', async () => {
  const copy = jest.fn();
  const select = jest.fn();
  await renderFields(
    <KiSwitch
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
    </KiSwitch>,
    [tokens],
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Copy Primary' }));
  expect(copy.mock.calls).toEqual([['Primary']]);
  expect(select).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('switch', { name: 'Primary' }));
  expect(select).toHaveBeenCalledTimes(1);
  expect(copy).toHaveBeenCalledTimes(1);
});
