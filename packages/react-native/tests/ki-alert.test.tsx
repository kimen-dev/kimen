// @native:ki-alert
// @spec:011-ki-alert
import { brushColor, increasedTheme } from './visual-contrast.fixture.js';
import { formContrast } from '../src/form-contrast.js';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { I18nManager, Platform, Pressable } from 'react-native';

import { KiAlert } from '@kimen/react-native/ki-alert';
import { KiIcon } from '@kimen/react-native/ki-icon';
import '@kimen/react-native/icons/circle';
import { action, first, hosts, material, paint, overlayTests, styles } from './overlay-support.js';

const { expectProfilePaint, overlayTheme, renderOverlay } = overlayTests('ki-alert');

const message = 'Storage is almost full.';
const card = () => first(hosts('View').filter((node) => styles(node).boxShadow !== undefined));

it('S1 S2 S5 S20 S26 S40 exposes the heading and message with token-backed card and tone fallbacks', async () => {
  const view = await renderOverlay(
    <KiAlert heading="Storage" tone="warning">
      {message}
    </KiAlert>,
  );
  expect(screen.getByText('Storage')).toBeOnTheScreen();
  expect(screen.getByText(message)).toBeOnTheScreen();
  expect(styles(screen.getByText(message)).fontWeight).toBe(500);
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
  expect(hosts('View').some((node) => styles(node).direction === 'rtl')).toBe(true);
  await expectProfilePaint(
    view,
    alert,
    'ki-alert-warning-bg',
    () => styles(card()).backgroundColor,
  );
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

it('S16 S28 hands focus to the screen after either focused action disappears', async () => {
  const onKiDismiss = jest.fn();
  const onDismissFocus = jest.fn(() => {
    expect(screen.queryByText(message)).toBeNull();
  });
  function Alert({ undo }: { undo: boolean }) {
    const [dismissed, setDismissed] = useState(false);
    return (
      <KiAlert
        dismissed={dismissed}
        dismissible={!undo}
        actions={
          undo && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Undo"
              onPress={() => {
                setDismissed(true);
              }}
            />
          )
        }
        onDismissFocus={onDismissFocus}
        onKiDismiss={onKiDismiss}
      >
        {message}
      </KiAlert>
    );
  }
  const view = await renderOverlay(<Alert undo={false} key="dismiss" />);
  await fireEvent(action('Dismiss'), 'focusCapture');
  await fireEvent.press(action('Dismiss'));
  expect(onDismissFocus).toHaveBeenCalledTimes(1);
  expect(onKiDismiss).toHaveBeenCalledTimes(1);
  await view.rerender(overlayTheme(<Alert undo key="undo" />));
  await fireEvent(action('Undo'), 'focusCapture');
  await fireEvent.press(action('Undo'));
  expect(onDismissFocus).toHaveBeenCalledTimes(2);
  expect(onKiDismiss).toHaveBeenCalledTimes(1);
});

it('S16 hands off after iOS accessibility activation of Dismiss without a focus event', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const onKiDismiss = jest.fn();
  const onDismissFocus = jest.fn(() => {
    expect(screen.queryByText(message)).toBeNull();
  });
  await renderOverlay(
    <KiAlert dismissible onDismissFocus={onDismissFocus} onKiDismiss={onKiDismiss}>
      {message}
    </KiAlert>,
  );
  await fireEvent(action('Dismiss'), 'accessibilityTap');
  expect(onDismissFocus).toHaveBeenCalledTimes(1);
  expect(onKiDismiss).toHaveBeenCalledTimes(1);
});

it('S33 keeps both the info edge and its icon visible in increased contrast', async () => {
  await renderOverlay(
    <KiAlert tone="info" icon={<KiIcon name="circle" />}>
      {message}
    </KiAlert>,
    {
      theme: increasedTheme,
    },
  );
  const style = styles(card());
  const tokens = increasedTheme().tokens;
  expect(Number(style.borderWidth)).toBeGreaterThan(0);
  expect(
    formContrast(
      String(style.borderColor),
      String(style.backgroundColor),
      tokens['ki-surface-base'],
    ),
  ).toBeGreaterThanOrEqual(3);
  const glyph = hosts('RNSVGGroup')[0];
  expect(
    formContrast(
      brushColor(glyph?.props.stroke),
      String(style.backgroundColor),
      tokens['ki-surface-base'],
    ),
  ).toBeGreaterThanOrEqual(3);
});

it('S6 S11 S23 aligns response actions with the message column and retains a circular dismiss surface', async () => {
  await renderOverlay(
    <KiAlert
      tone="warning"
      dismissible
      actions={<Pressable accessibilityRole="button" accessibilityLabel="Review" />}
    >
      {message}
    </KiAlert>,
  );
  const live = screen.getByRole('alert');
  const response = action('Review');
  expect(response.parent?.parent).toBe(live.parent);
  expect(styles(response.parent ?? response).flexWrap).toBe('wrap');
  expect(styles(live.parent ?? live).flex).toBe(1);
  const dismiss = action('Dismiss');
  expect(styles(dismiss).minWidth).toBeGreaterThanOrEqual(44);
  const circle = first(dismiss.queryAll((node) => styles(node).width === 24));
  expect(styles(circle)).toMatchObject({ height: 24, borderWidth: 1, backgroundColor: '#ffffff' });
  expect(Number(styles(circle).borderRadius)).toBeGreaterThanOrEqual(12);
});
