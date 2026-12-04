// @native:ki-confirmation
// @spec:098-ki-confirmation
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';

import { KiConfirmation } from '@kimen/react-native/ki-confirmation';
import { tokens as confirmationBase } from '@kimen/react-native/theme/onmars/ki-confirmation';
import { tokens as confirmationMd } from '@kimen/react-native/theme/material3/ki-confirmation';
import { tokens as checkboxBase } from '@kimen/react-native/theme/onmars/ki-checkbox';
import { tokens as checkboxMd } from '@kimen/react-native/theme/material3/ki-checkbox';
import { tokens as dialogBase } from '@kimen/react-native/theme/onmars/ki-dialog';
import { tokens as dialogMd } from '@kimen/react-native/theme/material3/ki-dialog';
import { compositeTests } from './composite-support.js';
import { action, first, hosts, modal, modalContainer, styles } from './overlay-support.js';

import { Animated, Platform } from 'react-native';

const { renderOverlay } = compositeTests(
  [confirmationBase, confirmationMd],
  [checkboxBase, checkboxMd],
  [dialogBase, dialogMd],
);

it.each(['android', 'ios'] as const)(
  'S8 plays the exit and rejects a queued decision on %s',
  async (os) => {
    jest.replaceProperty(Platform, 'OS', os);
    const start = jest.fn<ReturnType<typeof Animated.timing>['start']>();
    const timing = jest
      .spyOn(Animated, 'timing')
      .mockReturnValue({ start, stop: jest.fn(), reset: jest.fn() });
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
    const progress = timing.mock.lastCall?.[0];
    if (!(progress instanceof Animated.Value)) throw new Error('Missing confirmation entry');
    await act(() => {
      progress.setValue(0.5);
    });
    const surface = () => first(hosts('View').filter((node) => node.props.role === 'dialog'));
    expect(styles(surface()).opacity ?? 1).toBe(1);
    const queued = action('Delete report').props.onAccessibilityTap as () => void;
    await act(queued);
    expect(approve).not.toHaveBeenCalled();
    await fireEvent(modal(), 'show');
    const dismiss = action('Close').props.onAccessibilityTap as () => void;

    await act(() => {
      dismiss();
      queued();
    });
    await act(queued);

    expect(approve).not.toHaveBeenCalled();
    expect(modal().props.visible).toBe(true);
    expect(styles(surface()).opacity).toBe(1);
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
