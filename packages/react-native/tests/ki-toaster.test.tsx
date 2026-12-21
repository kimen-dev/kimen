// @native:ki-toaster
// @spec:049-ki-toast
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import {
  BackHandler,
  DeviceInfo,
  Dimensions,
  I18nManager,
  Platform,
  Pressable,
  View,
} from 'react-native';

import { KiButton } from '@kimen/react-native/ki-button';
import { KiToast } from '@kimen/react-native/ki-toast';
import { KiToaster } from '@kimen/react-native/ki-toaster';
import type { KiToasterProps } from '@kimen/react-native/ki-toaster';
import {
  action,
  first,
  hosts,
  mockScreenReaderTarget,
  queuedSpeech,
  overlayTests,
  styles,
} from './overlay-support.js';

import { themeGroups, themeSelector } from './theme-support.js';

const { overlayTheme, renderOverlay } = overlayTests('ki-toaster', 'ki-toast');

const notice = (name: string, duration = 0) => (
  <KiToast key={name} heading={name} duration={duration} dismissLabel={`Dismiss ${name}`} />
);
const names = () => screen.getAllByRole('status').map((node) => node.props.accessibilityLabel);
const box = () =>
  first(
    hosts('View').filter(
      (node) =>
        styles(node).paddingVertical !== undefined && node.props.pointerEvents === 'box-none',
    ),
  );

it('S14 S18 S19 S20 S33 S34 queues older children and restarts their full lifetime when visible', async () => {
  jest.useFakeTimers();
  const speech = queuedSpeech();
  const view = await renderOverlay(
    <KiToaster max={2}>
      {notice('One', 4000)}
      {notice('Two')}
    </KiToaster>,
  );
  expect(names()).toEqual(['One', 'Two']);
  await act(() => jest.advanceTimersByTimeAsync(2000));
  await view.rerender(
    overlayTheme(
      <KiToaster max={2}>
        {notice('One', 4000)}
        {notice('Two')}
        {notice('Three')}
      </KiToaster>,
    ),
  );
  expect(names()).toEqual(['Two', 'Three']);
  await fireEvent.press(action('Dismiss Three'));
  expect(names()).toEqual(['One', 'Two']);
  expect(speech.mock.calls.map(([text]) => text)).toEqual(['One', 'Two', 'Three', 'One']);
  await act(() => jest.advanceTimersByTimeAsync(3999));
  expect(names()).toEqual(['One', 'Two']);
  await act(() => jest.advanceTimersByTimeAsync(1));
  expect(names()).toEqual(['Two']);
  await fireEvent.press(action('Dismiss Two'));
  expect(screen.queryByLabelText('Notifications')).toBeNull();
});

it('S6 S7 S44 S45 protects the toast holding native focus until focus leaves', async () => {
  jest.useFakeTimers();
  const view = await renderOverlay(<KiToaster max={1}>{notice('One', 4000)}</KiToaster>);
  await act(() => jest.advanceTimersByTimeAsync(2000));
  const item = () =>
    first(hosts('View').filter((node) => typeof node.props.onFocusCapture === 'function'));
  await fireEvent(item(), 'focusCapture');
  await view.rerender(
    overlayTheme(
      <KiToaster max={1}>
        {notice('One', 4000)}
        {notice('Two')}
      </KiToaster>,
    ),
  );
  await act(() => jest.advanceTimersByTimeAsync(6000));
  expect(names()).toEqual(['One']);
  await fireEvent(item(), 'blurCapture');
  expect(names()).toEqual(['Two']);
});

it('S15 S16 S17 S21 S31 S32 S37 S38 lays out the named outlet independently of sibling actions', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  const measurements = jest.spyOn(Dimensions, 'get');
  const defaults = Dimensions.get('window');
  measurements.mockReturnValue({ ...defaults, width: 900 });
  const click = jest.fn();
  const stack = (placement: NonNullable<KiToasterProps['placement']>) => (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel="Help" onPress={click} />
      <KiToaster label="Avisos" placement={placement}>
        {notice('One')}
      </KiToaster>
    </>
  );
  const view = await renderOverlay(<View>{stack('top-end')}</View>, {
    tokens: { 'ki-toaster-inset-inline': 32, 'ki-toaster-inset-block': 32 },
  });
  expect(screen.getByLabelText('Avisos').props.role).toBe('group');
  expect(styles(box())).toMatchObject({
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    paddingVertical: 32,
    paddingHorizontal: 32,
  });
  expect(hosts('View').some((node) => styles(node).direction === 'rtl')).toBe(true);
  await fireEvent.press(action('Help'));
  expect(click).toHaveBeenCalledTimes(1);
  for (const [placement, justifyContent, alignItems] of [
    ['top-center', 'flex-start', 'center'],
    ['bottom-center', 'flex-end', 'center'],
    ['bottom-end', 'flex-end', 'flex-end'],
    ['unknown', 'flex-end', 'flex-end'],
  ] as const) {
    await view.rerender(overlayTheme(<View>{stack(placement)}</View>));
    expect(styles(box())).toMatchObject({ justifyContent, alignItems });
  }
  measurements.mockReturnValue({ ...defaults, width: 414 });
  await view.rerender(overlayTheme(<View key="narrow">{stack('top-end')}</View>));
  expect(styles(box())).toMatchObject({ justifyContent: 'flex-end', alignItems: 'center' });
});

it('S25 S26 hands off after iOS accessibility escape without a focus event', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const onDismissFocus = jest.fn();
  const reader = mockScreenReaderTarget('Dismiss Two');
  try {
    await renderOverlay(
      <KiToaster onDismissFocus={onDismissFocus}>
        {notice('One')}
        {notice('Two')}
      </KiToaster>,
    );
    const firstItem = first(
      hosts('View').filter((node) => typeof node.props.onAccessibilityEscape === 'function'),
    );
    await fireEvent(firstItem, 'accessibilityEscape');
    expect(names()).toEqual(['Two']);
    expect(reader.focus.mock.calls).toEqual([[reader.nativeTag]]);
    expect(onDismissFocus).toHaveBeenCalledTimes(1);
  } finally {
    reader.restore();
  }
});

it('S26 requests the next dismiss action for the screen reader and delegates keyboard handoff', async () => {
  const hardware = jest
    .spyOn((View as unknown as { prototype: { focus: () => void } }).prototype, 'focus')
    .mockClear();
  const onDismissFocus = jest.fn();
  const reader = mockScreenReaderTarget('Dismiss Two');
  try {
    await renderOverlay(
      <KiToaster onDismissFocus={onDismissFocus}>
        {notice('One')}
        {notice('Two')}
      </KiToaster>,
    );
    await fireEvent(action('Dismiss One'), 'focusCapture');
    await fireEvent.press(action('Dismiss One'));
    expect(screen.queryByRole('button', { name: 'Dismiss One' })).toBeNull();
    expect(reader.focus.mock.calls).toEqual([[reader.nativeTag]]);
    expect(hardware).not.toHaveBeenCalled();
    expect(onDismissFocus).toHaveBeenCalledTimes(1);
  } finally {
    reader.restore();
  }
});

it('S25 dismisses only the focused toast on Android Back and calls the screen fallback once', async () => {
  jest.useFakeTimers();
  jest.replaceProperty(Platform, 'OS', 'android');
  const back = jest.spyOn(BackHandler, 'addEventListener');
  const onKiDismiss = jest.fn();
  const onDismissFocus = jest.fn();
  await renderOverlay(
    <KiToaster onDismissFocus={onDismissFocus}>
      <KiToast heading="Saved" onKiDismiss={onKiDismiss} />
    </KiToaster>,
  );
  expect(back).not.toHaveBeenCalled();
  await fireEvent(action('Dismiss'), 'focusCapture');
  const handle = back.mock.calls.at(-1)?.[1];
  expect(handle).toBeDefined();
  await act(() => {
    expect(handle?.({ type: 'hardwareBackPress', timeStamp: 0 })).toBe(true);
  });
  expect(screen.queryByRole('button', { name: 'Dismiss' })).toBeNull();
  expect(onKiDismiss.mock.calls).toEqual([[{ reason: 'escape' }]]);
  expect(onDismissFocus).toHaveBeenCalledTimes(1);
});

it('S37 S38 offsets the fixed outlet at Android system bars and keeps the inline width', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  jest.spyOn(DeviceInfo, 'getConstants').mockReturnValue({
    ...DeviceInfo.getConstants(),
    isEdgeToEdge: true,
  });
  jest
    .spyOn(Dimensions, 'get')
    .mockReturnValue({ width: 900, height: 600, scale: 1, fontScale: 1 });
  await renderOverlay(<KiToaster placement="top-end">{notice('One')}</KiToaster>);
  const outlet = first(
    hosts('View').filter(
      (node) => styles(node).position === 'absolute' && node.props.pointerEvents === 'box-none',
    ),
  );
  expect(styles(outlet)).toMatchObject({
    paddingTop: expect.any(Number),
    paddingStart: 48,
    paddingEnd: 48,
    paddingBottom: 48,
  });
  expect(Number(styles(outlet).paddingTop)).toBeGreaterThanOrEqual(24);
});

it.each(['onmars', 'material3'] as const)(
  'S15 S17 S38 uses the safe window width in %s at 200%% text',
  async (theme) => {
    jest.replaceProperty(Platform, 'OS', 'android');
    jest
      .spyOn(Dimensions, 'get')
      .mockReturnValue({ width: 320, height: 640, scale: 3, fontScale: 2 });
    await renderOverlay(
      <View style={{ flex: 1 }}>
        <View style={{ height: 40 }} />
        <KiToaster placement="top-end" testID="outlet">
          {notice('Changes saved')}
          <KiToast
            key="sync"
            duration={0}
            heading="Sync complete"
            action={
              <KiButton size="sm" variant="ghost">
                View
              </KiButton>
            }
          />
        </KiToaster>
      </View>,
      { theme: themeSelector(theme), safeAreaInsets: { top: 24, bottom: 20, start: 10, end: 10 } },
    );
    const stack = screen.getByLabelText('Notifications');
    expect(styles(screen.getByTestId('outlet'))).toMatchObject({
      width: 320,
      height: 640,
      position: 'absolute',
    });
    expect(styles(stack)).toMatchObject({ width: '100%', maxWidth: 268 });
    expect(styles(box())).toMatchObject({ justifyContent: 'flex-end', alignItems: 'center' });
    expect(stack.props.pointerEvents).toBe('box-none');
    expect(screen.getByRole('status', { name: 'Changes saved' })).toBeVisible();
    expect(screen.getByRole('status', { name: 'Sync complete' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'View' })).toBeVisible();
  },
);

it('S33 an empty outlet needs only its own token group', async () => {
  await renderOverlay(<KiToaster />, { groups: themeGroups('onmars', 'ki-toaster') });
  expect(screen.queryByLabelText('Notifications')).toBeNull();
});
