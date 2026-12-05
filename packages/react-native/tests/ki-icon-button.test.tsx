// @native:ki-icon-button
// @spec:022-ki-icon-button
import { expect, it, jest } from '@jest/globals';
import { Platform } from 'react-native';
import { fireEvent, screen } from '@testing-library/react-native';
import { KiIcon } from '@kimen/react-native/ki-icon';
import { KiIconButton } from '@kimen/react-native/ki-icon-button';
import '@kimen/react-native/icons/x';
import '@kimen/react-native/icons/circle';
import { selectNativeTheme as material } from '@kimen/react-native/theme/material3';
import { renderThemed, styles, themed, svgHost, first, state, hosts, paint } from './support.js';

const label = 'Refresh';
const button = () => screen.getByRole('button', { name: label });
const painted = (role: 'button' | 'link' | 'togglebutton' = 'button') =>
  styles(
    first(
      screen
        .getByRole(role)
        .queryAll(
          (node) =>
            typeof styles(node).backgroundColor === 'string' &&
            typeof styles(node).borderWidth === 'number',
        ),
    ),
  );
const activate = (control = button()) => fireEvent(control, 'accessibilityTap');

it('S1 S2 S4 S5 S6 S7 S8 S12 S13 S14 defaults to an enabled named action and keeps hint and focus behavior current', async () => {
  const action = jest.fn();
  const view = await renderThemed(
    <KiIconButton label={label} accessibilityHint="Repeat the action" onClick={action}>
      <KiIcon name="x" label="Duplicate" />
    </KiIconButton>,
  );
  expect(button()).toBeEnabled();
  expect(button().props.accessibilityHint).toBe('Repeat the action');
  expect(screen.queryByRole('image')).toBeNull();
  expect(styles(button()).minWidth).toBe(44);
  await fireEvent.press(button());
  await fireEvent(button(), 'focus');
  expect(painted().outlineWidth).toBeGreaterThan(0);
  await activate();
  expect(action).toHaveBeenCalledTimes(2);
  await view.rerender(
    themed(<KiIconButton label={label} accessibilityHint="New hint" onClick={action} />),
  );
  expect(button().props.accessibilityHint).toBe('New hint');
  await view.rerender(themed(<KiIconButton disabled label={label} onClick={action} />));
  expect(button().props.accessibilityHint).toBeUndefined();
  expect(button()).toBeDisabled();
  expect(button().props.focusable).toBe(false);
  await fireEvent.press(button());
  await activate();
  expect(action).toHaveBeenCalledTimes(2);
});

it('S5 Android activates through a standard accessibility click once and blocks it while loading', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const action = jest.fn();
  const view = await renderThemed(<KiIconButton label={label} onClick={action} />);
  await fireEvent(button(), 'click', { nativeEvent: {} });
  expect(action).toHaveBeenCalledTimes(1);
  await view.rerender(themed(<KiIconButton label={label} loading onClick={action} />));
  await fireEvent(button(), 'click', { nativeEvent: {} });
  await view.rerender(themed(<KiIconButton label={label} disabled onClick={action} />));
  await fireEvent(button(), 'click', { nativeEvent: {} });
  expect(action).toHaveBeenCalledTimes(1);
});

it('S3 S10 S11 S15 S16 resolves fallback variants and schemes and warns on tertiary', async () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  const view = await renderThemed(<KiIconButton label={label} />);
  const base = painted().backgroundColor;
  await view.rerender(
    themed(<KiIconButton variant={'x' as 'primary'} size={'x' as 'md'} label={label} />),
  );
  expect(painted().backgroundColor).toBe(base);
  await view.rerender(themed(<KiIconButton variant="tertiary" label={label} />));
  expect(painted().backgroundColor).toBe(base);
  expect(warn).toHaveBeenCalledWith(expect.stringContaining('deprecated'));
  await view.rerender(themed(<KiIconButton label={label} />, { theme: material }));
  expect(painted().backgroundColor).not.toBe(base);
  const light = painted().backgroundColor;
  await view.rerender(themed(<KiIconButton label={label} />, { theme: material, scheme: 'dark' }));
  expect(painted().backgroundColor).not.toBe(light);
});

it('S19 S24 S26 S27 toggles selection, paints the selected outline and sizes both glyphs', async () => {
  const change = jest.fn();
  const view = await renderThemed(
    <KiIconButton
      label={label}
      toggle
      variant="outline"
      onKiChange={change}
      selectedSlot={<KiIcon name="circle" />}
    >
      <KiIcon name="x" />
    </KiIconButton>,
  );
  expect(svgHost().props.bbWidth).toBe(20);
  const tokens = {
    'ki-icon-button-md-icon-size': 29,
    'ki-icon-button-outline-selected-border': '#444477',
  };
  await view.rerender(
    themed(
      <KiIconButton
        label={label}
        toggle
        variant="outline"
        onKiChange={change}
        selectedSlot={<KiIcon name="circle" />}
      >
        <KiIcon name="x" />
      </KiIconButton>,
      { tokens },
    ),
  );
  expect(svgHost().props.bbWidth).toBe(29);
  await fireEvent.press(screen.getByRole('togglebutton', { name: label }));
  expect(change).toHaveBeenCalledTimes(1);
  expect(change).toHaveBeenCalledWith({ selected: true });
  expect(state(screen.getByRole('togglebutton')).checked).toBe(true);
  expect(painted('togglebutton').borderColor).toBe('#444477');
  expect(svgHost().props.bbWidth).toBe(29);
});

it('S20 removes both optional states after exposing explicit false', async () => {
  const view = await renderThemed(<KiIconButton label={label} pressed={false} expanded={false} />);
  expect(screen.getByRole('togglebutton').props.accessibilityState).toMatchObject({
    checked: false,
    expanded: false,
  });
  await view.rerender(themed(<KiIconButton label={label} />));
  expect(state(button()).checked).toBeUndefined();
  expect(state(button()).expanded).toBeUndefined();
});

it('S29 S30 uses active paint and shadow and disabled tone paint', async () => {
  const tokens = {
    'ki-button-primary-danger-rest-bg': '#441122',
    'ki-button-primary-active-overlay': '#112233',
    'ki-button-primary-danger-active-bg': '#123456',
    'ki-button-primary-danger-active-fg': '#fedcba',
    'ki-button-primary-danger-active-border': '#556677',
    'ki-button-primary-active-shadow': [
      { offsetX: 2, offsetY: 3, blurRadius: 4, spreadDistance: 0, color: '#000000', inset: false },
    ],
    'ki-button-primary-danger-disabled-bg': '#334455',
  };
  const view = await renderThemed(
    <KiIconButton label={label} variant="primary" tone="danger">
      <KiIcon name="x" />
    </KiIconButton>,
    {
      tokens,
    },
  );
  await fireEvent(button(), 'focus');
  await fireEvent(button(), 'pressIn');
  expect(painted()).toMatchObject({
    backgroundColor: '#123456',
    borderColor: '#556677',
    boxShadow: [expect.objectContaining({ offsetX: 2, offsetY: 3 })],
  });
  expect(painted().outlineWidth).toBeGreaterThan(0);
  expect(hosts('RNSVGGroup').some((node) => paint(node.props.stroke) === paint('#fedcba'))).toBe(
    true,
  );
  expect(
    button().queryAll((node) => styles(node).backgroundColor === '#112233').length,
  ).toBeGreaterThan(0);
  await view.rerender(
    themed(<KiIconButton label={label} variant="primary" tone="danger" disabled />, { tokens }),
  );
  expect(painted().backgroundColor).toBe('#334455');
});

it('S21 S22 S23 S25 S28 paints enabled hover, leaves selection fixed, and honors outline and toggle tokens', async () => {
  const sample = (
    variant: 'outline' | 'primary' | 'secondary' | 'tertiary' | 'quaternary' | 'ghost',
    toggle = false,
    selected = false,
  ) => (
    <KiIconButton label={label} variant={variant} toggle={toggle} selected={selected}>
      <KiIcon name="x" />
    </KiIconButton>
  );
  const settings = {
    tokens: {
      'ki-icon-button-outline-hover-bg': '#223344',
      'ki-icon-button-outline-hover-fg': '#334455',
      'ki-icon-button-outline-hover-border': '#445566',
      'ki-icon-button-toggle-unselected-hover-overlay': '#556677',
    },
  };
  const view = await renderThemed(sample('outline'), settings);
  const rest = painted();
  await fireEvent(button(), 'pointerEnterCapture', { nativeEvent: { pointerType: 'touch' } });
  expect(painted()).toEqual(rest);
  await fireEvent(button(), 'pointerEnterCapture', { nativeEvent: { pointerType: 'mouse' } });
  expect(painted()).toMatchObject({ backgroundColor: '#223344', borderColor: '#445566' });
  expect(svgHost().props.color).toBe('#334455');
  await fireEvent(button(), 'pointerLeaveCapture', { nativeEvent: { pointerType: 'mouse' } });
  expect(painted()).toEqual(rest);
  for (const variant of [
    'primary',
    'secondary',
    'tertiary',
    'quaternary',
    'ghost',
    'outline',
  ] as const) {
    await view.rerender(themed(sample(variant, true), settings));
    const control = screen.getByRole('togglebutton');
    await fireEvent(control, 'pointerEnterCapture', { nativeEvent: { pointerType: 'mouse' } });
    expect(
      control.queryAll(
        (child) =>
          styles(child).backgroundColor === (variant === 'outline' ? '#223344' : '#556677'),
      ).length,
    ).toBeGreaterThan(0);
    await fireEvent(control, 'pointerLeaveCapture', { nativeEvent: { pointerType: 'mouse' } });
    await view.rerender(themed(sample(variant, true, true), settings));
    const selectedPaint = painted('togglebutton');
    await fireEvent(control, 'pointerEnterCapture', { nativeEvent: { pointerType: 'mouse' } });
    expect(painted('togglebutton')).toEqual(selectedPaint);
    expect(control.queryAll((child) => styles(child).backgroundColor === '#556677')).toHaveLength(
      0,
    );
    await fireEvent(control, 'pointerLeaveCapture', { nativeEvent: { pointerType: 'mouse' } });
  }
});
