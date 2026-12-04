// @native:ki-confirmation
// @spec:098-ki-confirmation
import { expect, it, jest } from '@jest/globals';
import { act, screen } from '@testing-library/react-native';

import { KiConfirmation } from '@kimen/react-native/ki-confirmation';
import { compositeTests } from './composite-support.js';
import { action, modal, modalContainer } from './overlay-support.js';

import { Animated, Platform } from 'react-native';

const { renderOverlay } = compositeTests('ki-confirmation', 'ki-checkbox', 'ki-dialog');

it.each(['android', 'ios'] as const)(
  'S8 plays the exit and rejects a queued decision on %s',
  async (os) => {
    jest.replaceProperty(Platform, 'OS', os);
    const start = jest.fn<ReturnType<typeof Animated.timing>['start']>();
    jest.spyOn(Animated, 'timing').mockReturnValue({ start, stop: jest.fn(), reset: jest.fn() });
    const approve = jest.fn();
    await renderOverlay(
      <KiConfirmation
        heading="Delete?"
        action="delete"
        approveLabel="Delete report"
        denyLabel="Keep report"
        onKiApprove={approve}
      />,
      { motion: true },
    );
    const queued = action('Delete report').props.onAccessibilityTap as () => void;
    const dismiss = action('Close').props.onAccessibilityTap as () => void;

    await act(() => {
      dismiss();
      queued();
    });
    await act(queued);

    expect(approve).not.toHaveBeenCalled();
    expect(modal().props.visible).toBe(true);
    expect(modalContainer().props).toMatchObject({
      pointerEvents: 'none',
      accessibilityElementsHidden: true,
    });
    await act(() => {
      start.mock.lastCall?.[0]?.({ finished: true });
    });
    expect(screen.queryByText('Delete?', { includeHiddenElements: true })).toBeNull();
  },
);
