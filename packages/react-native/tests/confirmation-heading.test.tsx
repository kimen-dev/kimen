// @native:ki-confirmation
// @spec:098-ki-confirmation
import { expect, it, jest } from '@jest/globals';
import { screen, within } from '@testing-library/react-native';

import { KiConfirmation } from '@kimen/react-native/ki-confirmation';
import { tokens as confirmationBase } from '@kimen/react-native/theme/onmars/ki-confirmation';
import { tokens as confirmationMd } from '@kimen/react-native/theme/material3/ki-confirmation';
import { tokens as checkboxBase } from '@kimen/react-native/theme/onmars/ki-checkbox';
import { tokens as checkboxMd } from '@kimen/react-native/theme/material3/ki-checkbox';
import { tokens as dialogBase } from '@kimen/react-native/theme/onmars/ki-dialog';
import { tokens as dialogMd } from '@kimen/react-native/theme/material3/ki-dialog';
import { compositeTests } from './composite-support.js';

import { Platform } from 'react-native';
import { first, hosts } from './overlay-support.js';

const { renderOverlay } = compositeTests(
  [confirmationBase, confirmationMd],
  [checkboxBase, checkboxMd],
  [dialogBase, dialogMd],
);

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
