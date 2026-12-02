// @native:ki-button
// @spec:002-ki-button
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { Dimensions, I18nManager, Linking } from 'react-native';
import { KiButton } from '@kimen/react-native/ki-button';
import { KiIcon } from '@kimen/react-native/ki-icon';
import '@kimen/react-native/icons/x';
import { selectNativeTheme as material } from '@kimen/react-native/theme/material3';
import { renderThemed, styles, themed, svgHost, first, state } from './support.js';

const name = 'Save changes';
const button = () => screen.getByRole('button', { name });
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
const activate = (control = button()) =>
  fireEvent(control, 'accessibilityAction', { nativeEvent: { actionName: 'activate' } });

it('S1 S2 S3 S4 S5 S6 S14 uses generated omitted defaults and exposes focus, hint and activation', async () => {
  const action = jest.fn();
  const view = await renderThemed(
    <KiButton onClick={action} accessibilityHint="Apply the edits">
      {name}
    </KiButton>,
  );
  expect(button().props.accessibilityHint).toBe('Apply the edits');
  expect(button()).toBeEnabled();
  expect(styles(button()).minHeight).toBe(44);
  await fireEvent.press(button());
  expect(action).toHaveBeenCalledTimes(1);
  await fireEvent(button(), 'focus');
  expect(painted().outlineWidth).toBeGreaterThan(0);
  await activate();
  expect(action).toHaveBeenCalledTimes(2);
  await view.rerender(
    themed(
      <KiButton disabled onClick={action}>
        {name}
      </KiButton>,
    ),
  );
  expect(button()).toBeDisabled();
  await fireEvent.press(button());
  await activate();
  expect(action).toHaveBeenCalledTimes(2);
});

it('S9 S10 S11 S16 S17 applies the chosen palette, has compatible enum fallbacks and warns on tertiary', async () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  const view = await renderThemed(<KiButton>{name}</KiButton>);
  const baseline = painted().backgroundColor;
  await view.rerender(
    themed(
      <KiButton variant={'invalid' as 'primary'} tone={'invalid' as 'success'}>
        {name}
      </KiButton>,
    ),
  );
  expect(painted().backgroundColor).toBe(baseline);
  await view.rerender(themed(<KiButton variant="tertiary">{name}</KiButton>));
  expect(painted().backgroundColor).toBe(baseline);
  expect(warn).toHaveBeenCalledWith(expect.stringContaining('deprecated'));
  await view.rerender(themed(<KiButton>{name}</KiButton>, { theme: material }));
  expect(painted().backgroundColor).not.toBe(baseline);
  const light = painted().backgroundColor;
  await view.rerender(themed(<KiButton>{name}</KiButton>, { theme: material, scheme: 'dark' }));
  expect(painted().backgroundColor).not.toBe(light);
});

it('S19 S31 selected toggle reports one detail and honors selected outline ink', async () => {
  const changed = jest.fn();
  await renderThemed(
    <KiButton variant="outline" toggle onKiChange={changed}>
      {name}
    </KiButton>,
    {
      tokens: { 'ki-button-outline-selected-border': '#a31acc' },
    },
  );
  const control = screen.getByRole('togglebutton', { name });
  expect(state(control).checked).toBe(false);
  await fireEvent.press(control);
  expect(changed).toHaveBeenCalledWith({ selected: true });
  expect(state(screen.getByRole('togglebutton')).checked).toBe(true);
  expect(painted('togglebutton').borderColor).toBe('#a31acc');
});

it('S20 S21 S22 S23 S25 routes relative and fragment links through the host and HTTP(S) through Linking', async () => {
  const route = jest.fn();
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  const options = { onNavigate: route, tokens: { 'ki-button-primary-neutral-rest-bg': '#223344' } };
  const view = await renderThemed(
    <KiButton variant="primary" href="/start">
      {name}
    </KiButton>,
    options,
  );
  const link = () => screen.getByRole('link', { name });
  expect(painted('link').backgroundColor).toBe('#223344');
  await fireEvent.press(link());
  expect(route).toHaveBeenLastCalledWith('/start');
  await view.rerender(themed(<KiButton href="#start">{name}</KiButton>, options));
  await activate(link());
  expect(route).toHaveBeenLastCalledWith('#start');
  await view.rerender(themed(<KiButton href="https://example.test">{name}</KiButton>, options));
  await fireEvent.press(link());
  expect(open).toHaveBeenCalledWith('https://example.test');
  await view.rerender(
    themed(
      <KiButton href="https://example.test" disabled>
        {name}
      </KiButton>,
      options,
    ),
  );
  await fireEvent.press(link());
  expect(open).toHaveBeenCalledTimes(1);
});

it('S13 S15 S26 S33 S34 S35 S38 lays out token-sized glyphs, logical alignment and scalable compact text', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  const dimension = Dimensions.get('window');
  jest.spyOn(Dimensions, 'get').mockReturnValue({ ...dimension, fontScale: 2 });
  const view = await renderThemed(
    <KiButton size="xs" start={<KiIcon name="x" />}>
      {name}
    </KiButton>,
    {
      density: 'compact',
      tokens: {
        'ki-button-justify-content': 'start',
        'ki-button-inline-size': '100%',
        'ki-button-xs-icon-size': 27,
      },
    },
  );
  expect(styles(button())).toMatchObject({ direction: 'rtl', width: '100%', minHeight: 44 });
  const label = screen.getByText(name);
  expect(styles(label).fontSize).toBeGreaterThanOrEqual(12);
  expect(label.props.allowFontScaling).not.toBe(false);
  expect(label.props.numberOfLines).toBeUndefined();
  expect(svgHost().props.bbWidth).toBe(27);
  expect(
    button().queryAll((node) => styles(node).justifyContent === 'flex-start').length,
  ).toBeGreaterThan(0);
  await view.rerender(
    themed(<KiButton href="/start">{name}</KiButton>, {
      tokens: { 'ki-button-inline-size': '100%' },
    }),
  );
  expect(styles(screen.getByRole('link')).width).toBe('100%');
});

it('S36 S37 keeps pressed rest paint and overlays it, and applies the disabled tone palette', async () => {
  const palette = {
    'ki-button-primary-danger-rest-bg': '#441122',
    'ki-button-primary-active-overlay': '#112233',
    'ki-button-primary-danger-disabled-bg': '#334455',
  };
  const view = await renderThemed(
    <KiButton variant="primary" tone="danger">
      {name}
    </KiButton>,
    { tokens: palette },
  );
  await fireEvent(button(), 'pressIn');
  expect(painted().backgroundColor).toBe('#441122');
  expect(
    button().queryAll((node) => styles(node).backgroundColor === '#112233').length,
  ).toBeGreaterThan(0);
  await view.rerender(
    themed(
      <KiButton variant="primary" tone="danger" disabled>
        {name}
      </KiButton>,
      { tokens: palette },
    ),
  );
  expect(painted().backgroundColor).toBe('#334455');
});
