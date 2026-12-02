import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { AccessibilityInfo, Pressable, Text } from 'react-native';

import { KiPopover } from '@kimen/react-native/ki-popover';
import { KiTooltip } from '@kimen/react-native/ki-tooltip';
import { tokens as popoverMaterial } from '@kimen/react-native/theme/material3/ki-popover';
import { tokens as tooltipMaterial } from '@kimen/react-native/theme/material3/ki-tooltip';
import { tokens as popover } from '@kimen/react-native/theme/onmars/ki-popover';
import { tokens as tooltip } from '@kimen/react-native/theme/onmars/ki-tooltip';
import {
  action,
  first,
  hosts,
  layout,
  measureFrames,
  overlayTests,
  spoken,
  styles,
} from './overlay-support.js';

const { renderOverlay } = overlayTests([popover, popoverMaterial], [tooltip, tooltipMaterial]);
const trigger = <Pressable accessibilityRole="button" accessibilityLabel="Retention" />;
const hint = 'Logs are kept for 30 days.';

it('finding 6 a plain toggletip stays inline and its still-available trigger toggles it closed', async () => {
  const speech = spoken();
  const focus = jest.spyOn(AccessibilityInfo, 'setAccessibilityFocus').mockClear();
  const close = jest.fn();
  await renderOverlay(
    <KiPopover for={trigger} kind="toggletip" onKiClose={close}>
      <Text>{hint}</Text>
    </KiPopover>,
  );
  await fireEvent.press(action('Retention'));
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
