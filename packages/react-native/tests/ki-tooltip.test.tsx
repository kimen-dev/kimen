// @native:ki-tooltip
// @spec:013-ki-tooltip
import { formComposite, formContrast } from '../src/form-contrast.js';
import { themeSelector } from './theme-support.js';
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen, userEvent } from '@testing-library/react-native';
import { BackHandler, I18nManager, Platform, Pressable, Text, View } from 'react-native';

import { KiButton } from '@kimen/react-native/ki-button';
import { KiDialog } from '@kimen/react-native/ki-dialog';
import { KiIconButton } from '@kimen/react-native/ki-icon-button';

import { KiTooltip } from '@kimen/react-native/ki-tooltip';
import { tokens as tooltipTokens } from '@kimen/react-native/theme/onmars/ki-tooltip';
import type { KiTooltipProps } from '@kimen/react-native/ki-tooltip';
import {
  action,
  first,
  layout,
  material,
  measureFrames,
  modal,
  overlayTests,
  styles,
} from './overlay-support.js';

import { dispatchPointer, enablePressabilityPointerHover } from './pointer-support.js';

const { expectProfilePaint, overlayTheme, renderOverlay } = overlayTests('ki-tooltip');
const delays = tooltipTokens.select({});
const showDelay = Number(delays['ki-tooltip-show-delay']);
const hideDelay = Number(delays['ki-tooltip-hide-delay']);

const trigger = (onPress?: () => void) => (
  <Pressable accessibilityRole="button" accessibilityLabel="Graph" onPress={onPress}>
    <Text>Graph</Text>
  </Pressable>
);
const hint = 'Times use UTC.';
const preview = () => screen.getByTestId('kimen-tooltip-preview', { includeHiddenElements: true });
const hasPreview = () =>
  screen.queryByTestId('kimen-tooltip-preview', { includeHiddenElements: true });
const tooltip = (props: KiTooltipProps = {}) => (
  <KiTooltip label={hint} {...props}>
    {trigger()}
  </KiTooltip>
);

it('S1 S2 S7 S8 preserves tap, exposes the hint and hides the duplicate preview after release', async () => {
  jest.useFakeTimers();
  const tap = jest.fn();
  await renderOverlay(<KiTooltip label={hint}>{trigger(tap)}</KiTooltip>);
  await fireEvent.press(action('Graph'));
  expect(tap).toHaveBeenCalledTimes(1);
  expect(action('Graph').props.accessibilityHint).toBe(hint);
  await fireEvent(action('Graph'), 'longPress', { defaultPrevented: false });
  expect(preview().props.accessibilityElementsHidden).toBe(true);
  expect(tap).toHaveBeenCalledTimes(1);
  await fireEvent(action('Graph'), 'pressOut');
  await act(() => jest.runOnlyPendingTimersAsync());
  expect(hasPreview()).toBeNull();
  await fireEvent(action('Graph'), 'longPress', { defaultPrevented: false });
  await fireEvent(action('Graph'), 'blur');
  await act(() => jest.runOnlyPendingTimersAsync());
  expect(hasPreview()).toBeNull();
});

it('S7 deduplicates a text button’s resolved name and preserves its authored hint', async () => {
  await renderOverlay(
    <KiTooltip label="Send report">
      <KiButton accessibilityHint="Uploads immediately">
        Send <Text>report</Text>
      </KiButton>
    </KiTooltip>,
  );
  expect(action('Send report').props.accessibilityHint).toBe('Uploads immediately');
});

it('S7 preserves one copy of an equal authored hint and appends a distinct tooltip', async () => {
  const render = (label: string) => (
    <KiTooltip label={label}>
      <KiButton accessibilityHint="Changes permanently">Delete</KiButton>
    </KiTooltip>
  );
  const view = await renderOverlay(render('Changes permanently'));
  expect(action('Delete').props.accessibilityHint).toBe('Changes permanently');
  await view.rerender(overlayTheme(render('Requires confirmation')));
  expect(action('Delete').props.accessibilityHint).toBe(
    'Changes permanently Requires confirmation',
  );
});

it('S7 keeps distinct text when a native trigger has separate Text children', async () => {
  const render = (label: string) => (
    <KiTooltip label={label}>
      <Pressable accessibilityRole="button">
        <Text>Change</Text>
        <Text>settings</Text>
      </Pressable>
    </KiTooltip>
  );
  const view = await renderOverlay(render('Changesettings'));
  const control = screen.getByRole('button', { name: /Change.*settings/ });
  expect(control.props.accessibilityHint).toBe('Changesettings');
  await view.rerender(overlayTheme(render('Change, settings')));
  expect(control.props.accessibilityHint).toBeUndefined();
});

it('S7 retains a hint when a nested trigger contains text hidden by layout', async () => {
  await renderOverlay(
    <KiTooltip label="Hidden, Settings">
      <Pressable accessibilityRole="button">
        <View style={{ display: 'none' }}>
          <Text>Hidden</Text>
        </View>
        <Text>Settings</Text>
      </Pressable>
    </KiTooltip>,
  );
  expect(screen.getByRole('button').props.accessibilityHint).toBe('Hidden, Settings');
});

it('S7 retains a hint equal to visible text when an authored name takes precedence', async () => {
  const render = (label: string) => (
    <KiTooltip label="Deploy">
      <Pressable
        accessibilityRole="button"
        aria-label={label}
        accessibilityLabel="Deploy"
        accessibilityHint="Proceed with care."
      >
        <Text>Deploy</Text>
      </Pressable>
    </KiTooltip>
  );
  const view = await renderOverlay(render('Run deployment'));
  expect(action('Run deployment').props.accessibilityHint).toBe('Proceed with care. Deploy');
  await view.rerender(overlayTheme(render('Deploy')));
  expect(action('Deploy').props.accessibilityHint).toBe('Proceed with care.');
});

it('S7 leaves a composed button name to native and keeps its tooltip hint', async () => {
  function Filename() {
    return <Text>budget.csv</Text>;
  }
  await renderOverlay(
    <KiTooltip label="Delete">
      <KiButton>
        Delete <Filename />
      </KiButton>
    </KiTooltip>,
  );
  expect(action('Delete budget.csv').props.accessibilityLabel).toBeUndefined();
  expect(action('Delete budget.csv').props.accessibilityHint).toBe('Delete');
});

it.each([
  ['android', 'mouse'],
  ['ios', 'pen'],
] as const)(
  'S1 S2 S12 follows %s %s hover from the trigger to the preview and dismisses on exit',
  async (platform, pointerType) => {
    jest.replaceProperty(Platform, 'OS', platform);
    jest.useFakeTimers();
    enablePressabilityPointerHover();
    measureFrames([40, 200, 44, 44], [40, 200, 44, 44]);
    await renderOverlay(tooltip({ placement: 'top' }), {
      safeAreaInsets: { top: 0, bottom: 0, start: 0, end: 0 },
    });
    const graph = action('Graph');
    await dispatchPointer(graph, 'pointerEnter', 'touch');
    expect(hasPreview()).toBeNull();

    await dispatchPointer(graph, 'pointerEnter', pointerType);
    expect(hasPreview()).toBeNull();
    await act(() => jest.advanceTimersByTimeAsync(showDelay - 1));
    expect(hasPreview()).toBeNull();
    await act(() => jest.advanceTimersByTimeAsync(1));
    await fireEvent(preview(), 'layout', layout(60, 30));
    expect(styles(preview()).opacity).toBe(1);
    const bridge = screen.getByTestId('kimen-tooltip-hover-bridge', {
      includeHiddenElements: true,
    });
    const region = first([bridge.parent].filter((node) => node !== null));
    const leaveChild = async (target: typeof region) => {
      await fireEvent(region, 'pointerLeaveCapture', {
        target,
        currentTarget: region,
        nativeEvent: { pointerType },
      });
    };
    await leaveChild(graph);
    await act(() => jest.advanceTimersByTimeAsync(hideDelay + 1));
    expect(styles(preview()).opacity).toBe(1);
    expect(bridge.props.pointerEvents).toBe('box-only');
    const gap = styles(bridge);
    expect(Number(gap.height)).toBeGreaterThan(0);
    expect(Number(gap.top) + Number(gap.height)).toBe(0);
    expect(Number(gap.top)).toBe(Number(styles(preview()).top) + 30);
    expect(Number(gap.start)).toBeLessThanOrEqual(0);
    expect(Number(gap.start) + Number(gap.width)).toBeGreaterThanOrEqual(44);
    // Fabric leaves and enters individual children, without leaving their common parent.
    await dispatchPointer(bridge, 'pointerEnter', pointerType);
    await act(() => jest.advanceTimersByTimeAsync(2 * hideDelay));
    await leaveChild(bridge);
    await dispatchPointer(preview(), 'pointerEnter', pointerType);
    expect(styles(preview()).opacity).toBe(1);
    await leaveChild(preview());
    await dispatchPointer(region, 'pointerLeave', pointerType);
    await act(() => jest.advanceTimersByTimeAsync(hideDelay - 1));
    expect(styles(preview()).opacity).toBe(1);
    await act(() => jest.advanceTimersByTimeAsync(1));
    expect(hasPreview()).toBeNull();
  },
);

it('S4 S6 shows the measured tooltip on focus and removes it on blur on Android', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  measureFrames([40, 200, 44, 44]);
  await renderOverlay(tooltip());
  const graph = action('Graph');
  expect(graph.props.accessibilityHint).toBe(hint);
  await fireEvent(graph, 'focus');
  await fireEvent(preview(), 'layout', layout(60, 30));
  expect(styles(preview()).opacity).toBe(1);
  expect(screen.getByText(hint, { includeHiddenElements: true })).toBeOnTheScreen();
  await fireEvent(graph, 'blur');
  expect(hasPreview()).toBeNull();
  expect(action('Graph').props.accessibilityHint).toBe(hint);
});

it('S5 handles Android Back without claiming the iOS hardware Escape key', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const back = jest.spyOn(BackHandler, 'addEventListener');
  await renderOverlay(tooltip());
  await fireEvent(action('Graph'), 'longPress', { defaultPrevented: false });
  expect(hasPreview()).not.toBeNull();
  const callback = back.mock.calls.at(-1)?.[1];
  expect(callback).toBeDefined();
  await act(() => {
    expect(callback?.({ type: 'hardwareBackPress', timeStamp: 0 })).toBe(true);
  });
  expect(hasPreview()).toBeNull();
});

it('S13 omits blank hints and describes only direct text for a rich tooltip', async () => {
  const view = await renderOverlay(tooltip({ label: '  ' }));
  expect(action('Graph').props.accessibilityHint).toBeUndefined();
  await fireEvent(action('Graph'), 'longPress', { defaultPrevented: false });
  expect(hasPreview()).toBeNull();
  await view.rerender(
    overlayTheme(
      <KiTooltip for={trigger()} heading="Time zone">
        All times are UTC.<Text>Ignored control</Text>
      </KiTooltip>,
    ),
  );
  expect(action('Graph').props.accessibilityHint).toBe('Time zone All times are UTC.');
  await fireEvent(action('Graph'), 'longPress', { defaultPrevented: false });
  expect(screen.getByText('Time zone', { includeHiddenElements: true })).toBeOnTheScreen();
});

it('S3 S9 S10 S11 S14 S17 uses the default placement and recent measurement in the current theme and direction', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  measureFrames([30, 200, 36, 24], [0, 0, 320, 600]);
  const hint = tooltip({ placement: 'unknown' as 'top' });
  const view = await renderOverlay(hint, { scheme: 'light' });
  await fireEvent(action('Graph'), 'longPress', { defaultPrevented: false });
  await fireEvent(
    screen.getByTestId('kimen-inline-overlay-viewport', { includeHiddenElements: true }),
    'layout',
    layout(320, 600),
  );
  await fireEvent(preview(), 'layout', layout(56, 20));
  expect(Number(styles(preview()).top)).toBeLessThan(0);
  expect(styles(preview()).opacity).toBe(1);
  await expectProfilePaint(view, hint, 'ki-tooltip-bg', () => styles(preview()).backgroundColor);

  await view.rerender(
    overlayTheme(tooltip({ placement: 'end' }), { theme: material, scheme: 'dark' }),
  );
  expect(styles(preview()).start).toBeDefined();
  expect(styles(preview()).opacity).toBe(1);
});

it('a real press sequence invokes either long press or tap', async () => {
  jest.useFakeTimers();
  const tap = jest.fn();
  const hold = jest.fn();
  await renderOverlay(
    <KiTooltip label={hint}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Graph"
        onPress={tap}
        onLongPress={hold}
      />
    </KiTooltip>,
  );
  const user = userEvent.setup();
  await user.longPress(action('Graph'));
  expect(hold).toHaveBeenCalledTimes(1);
  expect(tap).not.toHaveBeenCalled();
  await user.press(action('Graph'));
  expect(tap).toHaveBeenCalledTimes(1);
});

it('S16 the Android modal dismisses a tooltip first and stays open until the next Back', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  jest.useFakeTimers();
  const close = jest.fn();
  const { renderOverlay } = overlayTests('ki-tooltip', 'ki-dialog');
  await renderOverlay(
    <KiDialog open heading="Review" onKiClose={close}>
      {tooltip()}
    </KiDialog>,
  );
  await fireEvent(modal(), 'show');
  await fireEvent(action('Graph'), 'longPress', { defaultPrevented: false });
  expect(hasPreview()).not.toBeNull();
  await fireEvent(modal(), 'requestClose');
  expect(hasPreview()).toBeNull();
  expect(action('Graph')).toBeOnTheScreen();
  expect(close).not.toHaveBeenCalled();
  await fireEvent(modal(), 'requestClose');
  await act(() => jest.advanceTimersByTimeAsync(17));
  expect(close).toHaveBeenCalledTimes(1);
});

it('S5 S15 dismisses a visible hint through the trigger’s named VoiceOver action', async () => {
  await renderOverlay(tooltip({ closeLabel: 'Hide help' }));
  await fireEvent(action('Graph'), 'longPress', { defaultPrevented: false });
  expect(action('Graph')).toHaveProp('accessibilityActions', [
    { name: 'dismiss', label: 'Hide help' },
  ]);
  await fireEvent(action('Graph'), 'accessibilityAction', {
    nativeEvent: { actionName: 'dismiss' },
  });
  expect(hasPreview()).toBeNull();
  expect(action('Graph')).toBeOnTheScreen();
  await fireEvent(action('Graph'), 'longPress', { defaultPrevented: false });
  await fireEvent(action('Graph'), 'accessibilityEscape');
  expect(hasPreview()).toBeNull();
});
it.each(['replacement', 'disabled', 'loading'] as const)(
  'S2 S6 dismisses a focused preview and cancels release on trigger %s',
  async (change) => {
    jest.replaceProperty(Platform, 'OS', 'android');
    jest.useFakeTimers();
    const clear = jest.spyOn(globalThis, 'clearTimeout');
    const graph = (key = 'graph', label = 'Graph', disabled = false, loading = false) => (
      <KiTooltip label={hint}>
        <KiIconButton
          key={key}
          label={label}
          toggle
          selected
          disabled={disabled}
          loading={loading}
        />
      </KiTooltip>
    );
    const focus = async (label: string) => {
      measureFrames([40, 200, 44, 44]);
      await fireEvent(screen.getByRole('togglebutton', { name: label }), 'focus');
      await fireEvent(preview(), 'layout', layout(60, 30));
      expect(styles(preview()).opacity).toBe(1);
    };
    const view = await renderOverlay(graph());
    await focus('Graph');
    const button = screen.getByRole('togglebutton', { name: 'Graph' });
    await fireEvent(button, 'longPress', { defaultPrevented: false });
    await fireEvent(button, 'pressOut');
    const pending = jest.getTimerCount();
    expect(pending).toBeGreaterThan(0);
    clear.mockClear();

    const next =
      change === 'replacement'
        ? graph('table', 'Table')
        : graph('graph', 'Graph', change === 'disabled', change === 'loading');
    await view.rerender(overlayTheme(next));
    expect(hasPreview()).toBeNull();
    expect(clear).toHaveBeenCalled();
    await view.rerender(overlayTheme(graph()));
    expect(hasPreview()).toBeNull();
    await focus('Graph');
  },
);

it('S1 S2 S12 keeps the tooltip open during a slow crossing longer than the hide delay', async () => {
  jest.useFakeTimers();
  enablePressabilityPointerHover();
  measureFrames([60, 200, 44, 44]);
  await renderOverlay(tooltip(), { safeAreaInsets: { top: 0, bottom: 0, start: 0, end: 0 } });
  const graph = action('Graph');
  await dispatchPointer(graph, 'pointerEnter', 'touch');
  await act(() => jest.advanceTimersByTimeAsync(showDelay));
  expect(hasPreview()).toBeNull();
  await dispatchPointer(graph, 'pointerEnter', 'mouse');
  await act(() => jest.advanceTimersByTimeAsync(showDelay));
  await fireEvent(preview(), 'layout', layout(106, 34));
  expect(styles(preview()).opacity).toBe(1);
  const bridge = screen.getByTestId('kimen-tooltip-hover-bridge', {
    includeHiddenElements: true,
  });
  const region = first([bridge.parent].filter((node) => node !== null));
  await dispatchPointer(graph, 'pointerLeave', 'mouse');
  await dispatchPointer(bridge, 'pointerEnter', 'mouse');
  await act(() => jest.advanceTimersByTimeAsync(2 * hideDelay));
  expect(styles(preview()).opacity).toBe(1);
  await dispatchPointer(bridge, 'pointerLeave', 'mouse');
  await dispatchPointer(preview(), 'pointerEnter', 'mouse');
  await act(() => jest.advanceTimersByTimeAsync(2 * hideDelay));
  expect(styles(preview()).opacity).toBe(1);
  await dispatchPointer(preview(), 'pointerLeave', 'mouse');
  await dispatchPointer(region, 'pointerLeave', 'mouse');
  await act(() => jest.advanceTimersByTimeAsync(hideDelay));
  expect(hasPreview()).toBeNull();
});

it('S4 S6 shows supplementary text while the trigger has focus', async () => {
  jest.useFakeTimers();
  await renderOverlay(tooltip());
  await fireEvent(action('Graph'), 'focus');
  await act(() => jest.runOnlyPendingTimersAsync());
  expect(hasPreview()).not.toBeNull();
  await fireEvent(action('Graph'), 'blur');
  await act(() => jest.runOnlyPendingTimersAsync());
  expect(hasPreview()).toBeNull();
});

// Rich tooltips use the raised surface even when the ordinary hint is inverse.
it.each(['onmars', 'material3'] as const)(
  'S9 S10 draws a 3:1 rich %s tooltip edge in increased contrast',
  async (name) => {
    for (const scheme of ['light', 'dark'] as const) {
      const selector = themeSelector(name);
      const theme: typeof selector = (settings) =>
        selector({ ...settings, increasedContrast: true });
      const page = theme({ scheme }).tokens['ki-surface-s0'];
      measureFrames([40, 100, 40, 20], [0, 0, 320, 600]);
      const view = await renderOverlay(
        <KiTooltip for={trigger()} heading="Time zone">
          {hint}
        </KiTooltip>,
        { theme, scheme },
      );
      await fireEvent(action('Graph'), 'longPress', { defaultPrevented: false });
      const viewport = screen.queryByTestId('kimen-inline-overlay-viewport', {
        includeHiddenElements: true,
      });
      if (viewport) await fireEvent(viewport, 'layout', layout(320, 600));
      await fireEvent(preview(), 'layout', layout(120, 60));
      expect(styles(preview()).opacity).toBe(1);
      const { borderColor, backgroundColor, borderWidth } = styles(preview());
      const fill = String(backgroundColor);
      const edge = formComposite(String(borderColor), fill);
      expect(borderWidth).toBeGreaterThan(0);
      expect(formContrast(edge, fill, page)).toBeGreaterThanOrEqual(3);
      expect(formContrast(edge, page, page)).toBeGreaterThanOrEqual(3);
      await view.unmount();
    }
  },
);
