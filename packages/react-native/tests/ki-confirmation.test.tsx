// @native:ki-confirmation
// @spec:098-ki-confirmation
import { AuthoredField, renderAuthoredForm } from './authored-form-support.js';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen, within } from '@testing-library/react-native';
import { Text } from 'react-native';

import { KiConfirmation } from '@kimen/react-native/ki-confirmation';
import { state } from './support.js';
import { compositeTests } from './composite-support.js';
import {
  action,
  material,
  modal,
  modalContainer,
  queuedSpeech,
  styles,
} from './overlay-support.js';

const { overlayTheme, renderOverlay } = compositeTests(
  'ki-confirmation',
  'ki-checkbox',
  'ki-dialog',
);

const request = {
  heading: 'Delete this report?',
  action: 'delete_report',
  approveLabel: 'Delete report',
  denyLabel: 'Keep report',
};

it('S1 S2 S4 S7 S17 S22 S23 shows context and reports an explicit preference exactly once', async () => {
  const approve = jest.fn();
  const deny = jest.fn();
  await renderOverlay(
    <KiConfirmation
      {...request}
      remember
      tone="danger"
      consequence="This deletion is permanent."
      onKiApprove={approve}
      onKiDeny={deny}
    >
      <Text>Weekly report</Text>
    </KiConfirmation>,
  );
  expect(screen.getByText('delete_report')).toBeOnTheScreen();
  expect(screen.getByText('Weekly report')).toBeOnTheScreen();
  expect(screen.getByText('This deletion is permanent.')).toBeOnTheScreen();
  expect(
    screen
      .getAllByRole('button')
      .map((row) =>
        within(row).queryByText('Keep report')
          ? 'Keep report'
          : within(row).queryByText('Delete report')
            ? 'Delete report'
            : '',
      )
      .indexOf('Keep report'),
  ).toBeLessThan(
    screen
      .getAllByRole('button')
      .map((row) =>
        within(row).queryByText('Keep report')
          ? 'Keep report'
          : within(row).queryByText('Delete report')
            ? 'Delete report'
            : '',
      )
      .indexOf('Delete report'),
  );
  expect(styles(action('Delete report')).minHeight).toBeGreaterThanOrEqual(44);
  await fireEvent(screen.getByRole('checkbox'), 'accessibilityTap');
  expect(state(screen.getByRole('checkbox')).checked).toBe(true);
  expect(approve).not.toHaveBeenCalled();
  await fireEvent(action('Delete report'), 'accessibilityTap');
  expect(approve).toHaveBeenCalledTimes(1);
  expect(approve).toHaveBeenCalledWith({ remember: true });
  expect(action('Keep report')).toBeDisabled();
  await fireEvent.press(action('Keep report'));
  expect(deny).not.toHaveBeenCalled();
});

it('S3 S5 S6 handles refusal, summarizes the result and resets a replacement request', async () => {
  const deny = jest.fn();
  const view = await renderOverlay(<KiConfirmation {...request} remember onKiDeny={deny} />);
  await fireEvent.press(screen.getByRole('checkbox'));
  await fireEvent.press(action('Keep report'));
  expect(deny).toHaveBeenCalledTimes(1);
  expect(deny).toHaveBeenCalledWith();
  await view.rerender(
    overlayTheme(
      <KiConfirmation {...request} state="denied" resolvedBy="Mara" resolvedAt="10:32" />,
    ),
  );
  expect(screen.getByText('Denied')).toBeOnTheScreen();
  expect(screen.getByText('Mara')).toBeOnTheScreen();
  expect(screen.getByText('10:32')).toBeOnTheScreen();
  expect(screen.queryByRole('checkbox')).toBeNull();
  await view.rerender(overlayTheme(<KiConfirmation {...request} action="delete_draft" remember />));
  expect(state(screen.getByRole('checkbox')).checked).toBe(false);
  expect(action('Delete report')).toBeEnabled();
});

it('S8 S9 S10 S13 S14 S15 S16 keeps a pending request named and visible when dismissal is attempted', async () => {
  const approve = jest.fn();
  const queued = queuedSpeech();
  await renderOverlay(<KiConfirmation {...request} onKiApprove={approve} />, {
    theme: material,
    scheme: 'dark',
    increasedContrast: true,
    direction: 'rtl',
  });
  expect(modalContainer().props.accessibilityLabel).toBe(request.heading);
  expect(queued).toHaveBeenCalledWith(request.heading, { queue: true });
  await fireEvent(modal(), 'show');
  await fireEvent(modal(), 'requestClose');
  expect(approve).not.toHaveBeenCalled();
  expect(action('Delete report')).toBeEnabled();
  expect(screen.getByText('delete_report')).toBeOnTheScreen();
});

it('S18 S19 withholds incomplete decisions and warns when development labels are missing', async () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  try {
    const view = await renderOverlay(<KiConfirmation {...request} action="" />);
    expect(screen.queryByRole('button', { name: request.approveLabel })).toBeNull();
    await view.rerender(overlayTheme(<KiConfirmation {...request} approveLabel="" />));
    expect(screen.queryByRole('button', { name: request.denyLabel })).toBeNull();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('approve-label and deny-label'));
  } finally {
    warn.mockRestore();
  }
});

it('S12 approves the request without submitting or contributing data to its form', async () => {
  const approve = jest.fn();
  const { form, onKiSubmit } = await renderAuthoredForm(
    <>
      <AuthoredField name="preference" value="email" />
      <KiConfirmation {...request} remember onKiApprove={approve} />
    </>,
    'ki-confirmation',
    'ki-checkbox',
    'ki-dialog',
  );
  await fireEvent.press(screen.getByRole('checkbox'));
  await fireEvent.press(action('Delete report'));
  expect(approve.mock.calls).toEqual([[{ remember: true }]]);
  expect(onKiSubmit).not.toHaveBeenCalled();
  expect(await form.getFormData()).toEqual([['preference', 'email']]);
});
