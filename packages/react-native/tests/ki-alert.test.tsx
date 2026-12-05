// @native:ki-alert
// @spec:011-ki-alert
import { tokens as baseAlert } from '@kimen/react-native/theme/onmars/ki-alert';
import { tokens as alertMaterial } from '@kimen/react-native/theme/material3/ki-alert';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { I18nManager, Pressable } from 'react-native';

import { KiAlert } from '@kimen/react-native/ki-alert';
import { KiIcon } from '@kimen/react-native/ki-icon';
import '@kimen/react-native/icons/circle';
import { action, first, hosts, material, paint, overlayTests, styles } from './overlay-support.js';

const { overlayTheme, renderOverlay } = overlayTests([baseAlert, alertMaterial]);

const message = 'Storage is almost full.';
const card = () => first(hosts('View').filter((node) => styles(node).boxShadow !== undefined));

it('S1 S2 S5 S20 S26 exposes the heading and message with token-backed card and tone fallbacks', async () => {
  const view = await renderOverlay(
    <KiAlert heading="Storage" tone="warning">
      {message}
    </KiAlert>,
  );
  expect(screen.getByText('Storage')).toBeOnTheScreen();
  expect(screen.getByText(message)).toBeOnTheScreen();
  const colors = [styles(card()).backgroundColor];
  for (const tone of ['info', 'success', 'danger', 'neutral', 'unknown']) {
    await view.rerender(overlayTheme(<KiAlert tone={tone}>{message}</KiAlert>));
    colors.push(styles(card()).backgroundColor);
  }
  expect(new Set(colors.slice(0, -1)).size).toBe(5);
  expect(colors.at(-1)).toBe(colors.at(-2));
  expect(styles(card()).borderWidth).toBeGreaterThan(0);
});

it('S3 S4 S6 S7 S8 S11 S12 S19 S27 S35 names the optional dismiss action and resets after a prop change', async () => {
  const dismiss = jest.fn();
  const view = await renderOverlay(
    <KiAlert heading="Storage" onKiDismiss={dismiss}>
      {message}
    </KiAlert>,
  );
  expect(screen.queryByRole('button')).toBeNull();
  await view.rerender(
    overlayTheme(
      <KiAlert dismissible heading="Storage" onKiDismiss={dismiss}>
        {message}
      </KiAlert>,
    ),
  );
  await fireEvent(action('Dismiss'), 'focus');
  expect(styles(action('Dismiss')).outlineWidth).toBeGreaterThan(0);
  await fireEvent(action('Dismiss'), 'accessibilityTap');
  expect(dismiss).toHaveBeenCalledTimes(1);
  expect(dismiss).toHaveBeenCalledWith(null);
  expect(screen.queryByText(message)).toBeNull();
  await view.rerender(
    overlayTheme(
      <KiAlert dismissed dismissible dismissLabel="Descartar">
        {message}
      </KiAlert>,
    ),
  );
  await view.rerender(
    overlayTheme(
      <KiAlert dismissed={false} dismissible dismissLabel="Descartar">
        {message}
      </KiAlert>,
    ),
  );
  expect(action('Descartar')).toBeEnabled();
});

it('S9 S10 S17 S18 S23 S24 S25 S29 S30 keeps actions separate from the urgent or polite message', async () => {
  const actionCallback = jest.fn();
  const upgrade = (
    <Pressable accessibilityRole="button" accessibilityLabel="Upgrade" onPress={actionCallback} />
  );
  const view = await renderOverlay(
    <KiAlert tone="danger" actions={upgrade}>
      {message}
    </KiAlert>,
  );
  const live = screen.getByRole('alert');
  expect(live.props.accessibilityLiveRegion).toBe('assertive');
  expect(live.queryAll((n) => n.props.accessibilityRole === 'button')).toHaveLength(0);
  await fireEvent.press(action('Upgrade'));
  expect(actionCallback).toHaveBeenCalledTimes(1);
  expect(screen.getByText(message)).toBeOnTheScreen();
  for (const [tone, role, urgency] of [
    ['warning', 'alert', 'assertive'],
    ['info', 'status', 'polite'],
    ['success', 'status', 'polite'],
    ['neutral', 'status', 'polite'],
  ] as const) {
    await view.rerender(overlayTheme(<KiAlert tone={tone}>{message}</KiAlert>));
    expect(screen.getByRole(role).props.accessibilityLiveRegion).toBe(urgency);
    expect(screen.queryByRole('button')).toBeNull();
  }
});

it('S21 S22 S36 S37 S38 S39 omits empty icon space and replaces the tone glyph with the authored glyph', async () => {
  const view = await renderOverlay(<KiAlert>{message}</KiAlert>);
  expect(hosts('RNSVGSvgView')).toHaveLength(0);
  await view.rerender(overlayTheme(<KiAlert tone="warning">{message}</KiAlert>));
  const baseline = hosts('RNSVGPath').map((node) => node.props.d);
  expect(baseline.length).toBeGreaterThan(0);
  await view.rerender(
    overlayTheme(
      <KiAlert tone="warning" layout="stacked" icon={<KiIcon name="circle" label="Duplicate" />}>
        {message}
      </KiAlert>,
    ),
  );
  expect(hosts('RNSVGSvgView')).toHaveLength(1);
  expect(screen.queryByRole('image')).toBeNull();
  expect(hosts('RNSVGCircle')).toHaveLength(1);
  expect(hosts('View').some((node) => styles(node).flexDirection === 'column')).toBe(true);
});

it('S13 S14 S15 S31 S32 S34 follows the current theme and direction and keeps its token shadow', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  const alert = <KiAlert tone="warning">{message}</KiAlert>;
  const view = await renderOverlay(alert, { scheme: 'light' });
  const light = styles(card()).backgroundColor;
  expect(hosts('View').some((node) => styles(node).direction === 'rtl')).toBe(true);
  await view.rerender(overlayTheme(alert, { scheme: 'dark' }));
  const dark = styles(card()).backgroundColor;
  expect(dark).not.toBe(light);
  await view.rerender(overlayTheme(alert, { theme: material, scheme: 'dark' }));
  expect(styles(card()).backgroundColor).not.toBe(dark);
  expect(styles(card()).boxShadow).toBeDefined();
  expect(paint(styles(card()).backgroundColor)).toBeDefined();

  await view.rerender(
    overlayTheme(alert, {
      theme: material,
      scheme: 'dark',
      tokens: { 'ki-alert-shell-padding': 0 },
    }),
  );
  expect(hosts('View').some((node) => styles(node).padding === 0)).toBe(true);
});
