// @native:ki-confirmation
// @spec:098-ki-confirmation
import { expect, it, jest } from '@jest/globals';
import { screen, within } from '@testing-library/react-native';

import { KiConfirmation } from '@kimen/react-native/ki-confirmation';
import { compositeTests } from './composite-support.js';

import { Platform } from 'react-native';
import { first, hosts } from './overlay-support.js';

const { renderOverlay } = compositeTests('ki-confirmation', 'ki-note', 'ki-checkbox', 'ki-dialog');

const request = {
  heading: 'Delete this report?',
  action: 'delete_report',
  approveLabel: 'Delete report',
  denyLabel: 'Keep report',
};

it('S7 exposes the static question without a hardware focus stop and keeps refusal before approval', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  await renderOverlay(<KiConfirmation {...request} />);
  const question = first(hosts('View').filter(({ props }) => props.accessibilityRole === 'header'));
  expect(question.props).toMatchObject({
    accessible: false,
    focusable: false,
    accessibilityLabel: request.heading,
    importantForAccessibility: 'yes',
  });
  const decisions = screen
    .getAllByRole('button')
    .filter(
      (control) =>
        within(control).queryByText(request.denyLabel) ??
        within(control).queryByText(request.approveLabel),
    );
  expect(
    decisions.map((control) =>
      within(control).queryByText(request.denyLabel) ? 'deny' : 'approve',
    ),
  ).toEqual(['deny', 'approve']);
  expect(decisions.every((control) => control.props.focusable === true)).toBe(true);
});
