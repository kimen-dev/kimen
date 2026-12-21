// @native:ki-popover
// @spec:080-ki-popover
import { formComposite, formContrast } from '../src/form-contrast.js';
import { themeSelector } from './theme-support.js';
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { AccessibilityInfo, Animated, Dimensions, Platform, Pressable, Text } from 'react-native';

import { KiPopover } from '@kimen/react-native/ki-popover';
import { KiTooltip } from '@kimen/react-native/ki-tooltip';
import {
  action,
  first,
  hosts,
  layout,
  measureFrames,
  overlayTests,
  paint,
  modal,
  spoken,
  styles,
} from './overlay-support.js';

const { renderOverlay, overlayTheme } = overlayTests('ki-popover', 'ki-tooltip');
const trigger = <Pressable accessibilityRole="button" accessibilityLabel="Retention" />;
const hint = 'Logs are kept for 30 days.';
const tip = () => first(hosts('View').filter((node) => node.props.role === 'status'));
const inlineViewport = () =>
  screen.getByTestId('kimen-inline-overlay-viewport', { includeHiddenElements: true });

it('finding 6 a plain toggletip stays inline and its still-available trigger toggles it closed', async () => {
  const speech = spoken();
  const focus = jest.spyOn(AccessibilityInfo, 'setAccessibilityFocus').mockClear();
  const close = jest.fn();
  measureFrames([40, 100, 40, 20], [0, 0, 320, 600]);
  await renderOverlay(
    <KiPopover for={trigger} kind="toggletip" onKiClose={close}>
      <Text>{hint}</Text>
    </KiPopover>,
  );
  await fireEvent.press(action('Retention'));
  await fireEvent(inlineViewport(), 'layout', layout(320, 600));
  await fireEvent(tip(), 'layout', layout(110, 30));
  expect(hosts('Modal')).toHaveLength(0);
  expect(action('Retention').props.accessibilityState).toMatchObject({ expanded: true });
  expect(screen.getByText(hint)).toBeOnTheScreen();
  expect(speech).toHaveBeenCalledWith(hint);
  expect(focus).not.toHaveBeenCalled();
  await fireEvent.press(action('Retention'));
  expect(screen.queryByText(hint)).toBeNull();
  expect(close).toHaveBeenCalledTimes(1);
});

it('finding 10 the rich popover applies its own surface paint and typography', async () => {
  measureFrames([40, 100, 40, 20], [0, 0, 320, 600]);
  await renderOverlay(
    <KiPopover for={trigger} appearance="rich" open>
      {hint}
    </KiPopover>,
    {
      tokens: {
        'ki-popover-bg': '#112233',
        'ki-tooltip-rich-bg': '#554433',
        'ki-tooltip-rich-fg': '#ffffff',
        'ki-tooltip-rich-font-size': 21,
        'ki-tooltip-rich-line-height': 30,
      },
    },
  );
  const shell = first(hosts('View').filter((node) => styles(node).boxShadow !== undefined));
  await fireEvent(shell, 'layout', layout(110, 80));
  expect(styles(shell).backgroundColor).toBe('#554433');
  expect(styles(screen.getByText(hint))).toMatchObject({
    color: '#ffffff',
    fontSize: 21,
    lineHeight: 30,
  });
});

it('finding 11 reopening a tooltip requires a new anchor and panel measurement before painting', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  jest.useFakeTimers();
  measureFrames([40, 100, 40, 20], [90, 200, 0, 0], [60, 170, 45, 24]);
  const preview = () =>
    screen.getByTestId('kimen-tooltip-preview', { includeHiddenElements: true });
  const hold = () => fireEvent(action('Retention'), 'longPress', { defaultPrevented: false });
  await renderOverlay(<KiTooltip label={hint}>{trigger}</KiTooltip>);
  await hold();
  await fireEvent(preview(), 'layout', layout(90, 25));
  expect(styles(preview()).opacity).toBe(1);
  await fireEvent(action('Retention'), 'pressOut');
  await fireEvent(action('Retention'), 'blur');
  await act(() => jest.runOnlyPendingTimersAsync());
  await hold();
  expect(styles(preview()).opacity).toBe(0);
  await fireEvent(action('Retention'), 'pressOut');
  await act(() => jest.runOnlyPendingTimersAsync());
  await hold();
  expect(styles(preview()).opacity).toBe(0);
  await fireEvent(preview(), 'layout', layout(95, 30));
  expect(styles(preview()).opacity).toBe(1);
});

it('S8 S10 an inline toggletip flips at the window edge and honors placement and arrow', async () => {
  jest
    .spyOn(Dimensions, 'get')
    .mockReturnValue({ width: 320, height: 600, scale: 1, fontScale: 1 });
  measureFrames([100, 565, 40, 20], [0, 0, 320, 600]);
  const settings = { tokens: { 'ki-popover-gap': 4, 'ki-popover-arrow-size': 6 } };
  const view = await renderOverlay(
    <KiPopover for={trigger} kind="toggletip" placement="bottom-start" arrow open>
      {hint}
    </KiPopover>,
    settings,
  );
  await fireEvent(inlineViewport(), 'layout', layout(320, 600));
  await fireEvent(tip(), 'layout', layout(80, 30));
  expect(hosts('Modal')).toHaveLength(0);
  expect(styles(tip())).toMatchObject({ position: 'absolute', top: -40, start: 0, opacity: 1 });
  expect(hosts('RNSVGPath')).toHaveLength(2);
  expect(hosts('View').some((node) => styles(node).bottom === -7)).toBe(true);
  await view.rerender(
    overlayTheme(
      <KiPopover for={trigger} kind="toggletip" placement="top-end" arrow={false} open>
        {hint}
      </KiPopover>,
      settings,
    ),
  );
  expect(styles(tip())).toMatchObject({ top: -34, start: -40, opacity: 1 });
  expect(hosts('RNSVGPath')).toHaveLength(0);
});

it('S8 S10 clamps the inline toggletip inside a measured iOS left inset', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  jest
    .spyOn(Dimensions, 'get')
    .mockReturnValue({ width: 400, height: 600, scale: 1, fontScale: 1 });
  measureFrames([50, 180, 40, 20], [44, 0, 356, 600]);
  await renderOverlay(
    <KiPopover for={trigger} kind="toggletip" placement="top-end" arrow={false} open>
      {hint}
    </KiPopover>,
  );
  const viewport = screen.queryByTestId('kimen-inline-overlay-viewport', {
    includeHiddenElements: true,
  });
  if (viewport) {
    await fireEvent(viewport, 'layout', layout(356, 600));
  }
  await fireEvent(tip(), 'layout', layout(200, 30));
  expect(styles(tip())).toMatchObject({ start: -6, opacity: 1 });
});

it('S8 S10 points an unanimated bottom-start popover arrow at its measured trigger and strokes the exposed edges', async () => {
  jest
    .spyOn(Dimensions, 'get')
    .mockReturnValue({ width: 400, height: 600, scale: 1, fontScale: 1 });
  const timing = jest.spyOn(Animated, 'timing');
  measureFrames([40, 100, 80, 20], [0, 0, 400, 600]);
  await renderOverlay(
    <KiPopover for={trigger} kind="toggletip" placement="bottom-start" arrow open>
      {hint}
    </KiPopover>,
    {
      motion: true,
      tokens: {
        'ki-popover-arrow-size': 10,
        'ki-popover-border': '#112233',
        'ki-popover-border-width': 1,
      },
    },
  );
  await fireEvent(inlineViewport(), 'layout', layout(400, 600));
  await fireEvent(tip(), 'layout', layout(240, 40));
  const arrow = first(
    tip().queryAll(
      (node) =>
        node.type === 'View' &&
        Number(styles(node).top) < 0 &&
        styles(node).position === 'absolute',
    ),
  );
  expect(styles(arrow).start).toBeCloseTo(28, 0);
  const surfaceArrow = screen.getByTestId('kimen-overlay-arrow');
  expect(
    surfaceArrow
      .queryAll((node) => node.type === 'RNSVGPath')
      .some(
        (node) =>
          paint(node.props.stroke) === paint('#112233') && Number(node.props.strokeWidth) === 1,
      ),
  ).toBe(true);
  expect(styles(tip()).opacity).toBe(1);
  expect(timing).not.toHaveBeenCalled();
  await fireEvent.press(action('Retention'));
  expect(screen.queryByText(hint)).toBeNull();
});

it.each(['onmars', 'material3'] as const)(
  'S9 S10 keeps normal and rich %s popover perimeters visible in increased contrast',
  async (name) => {
    for (const scheme of ['light', 'dark'] as const) {
      const selector = themeSelector(name);
      const theme: typeof selector = (settings) =>
        selector({ ...settings, increasedContrast: true });
      const page = theme({ scheme }).tokens['ki-surface-s0'];
      for (const appearance of ['default', 'rich'] as const) {
        measureFrames([40, 100, 40, 20], [0, 0, 320, 600]);
        const view = await renderOverlay(
          <KiPopover for={trigger} appearance={appearance} open>
            {hint}
          </KiPopover>,
          { theme, scheme },
        );
        const panel = first(hosts('View').filter((node) => styles(node).boxShadow !== undefined));
        const { borderColor, backgroundColor, borderWidth } = styles(panel);
        const fill = String(backgroundColor);
        const edge = formComposite(String(borderColor), fill);
        expect(borderWidth).toBeGreaterThan(0);
        expect(formContrast(edge, fill, page)).toBeGreaterThanOrEqual(3);
        expect(formContrast(edge, page, page)).toBeGreaterThanOrEqual(3);
        await view.unmount();
      }
    }
  },
);

it('S3 S4 S8 shows and dismisses an interactive popover immediately after native measurement', async () => {
  const timing = jest.spyOn(Animated, 'timing');
  measureFrames([40, 100, 40, 20], [0, 0, 320, 600]);
  await renderOverlay(
    <KiPopover for={trigger} open>
      {hint}
    </KiPopover>,
    { motion: true },
  );
  const panel = first(hosts('View').filter((node) => styles(node).boxShadow !== undefined));
  await fireEvent(panel, 'layout', layout(110, 80));
  expect(styles(panel).opacity).toBe(1);
  expect(timing).not.toHaveBeenCalled();
  const dismiss = modal().props.onDismiss as () => void;
  await fireEvent(modal(), 'requestClose');
  expect(hosts('Modal')).toHaveLength(0);
  await act(dismiss);
  expect(screen.queryByText(hint)).toBeNull();
});
