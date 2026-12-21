// @native:ki-plan-step
// @spec:212-ki-plan
import { expect, it } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { hosts, renderThemed, styles, reducedMotionTheme } from './support.js';
import { KiPlanStep } from '@kimen/react-native/ki-plan-step';
import { tokens as KiButtonTokens } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens as KiIconTokens } from '@kimen/react-native/theme/onmars/ki-icon';
import { tokens as KiIconButtonTokens } from '@kimen/react-native/theme/onmars/ki-icon-button';
import { tokens as KiSpinnerTokens } from '@kimen/react-native/theme/onmars/ki-spinner';
import { tokens as KiPlanStepTokens } from '@kimen/react-native/theme/onmars/ki-plan-step';

const options = {
  groups: [KiButtonTokens, KiIconTokens, KiIconButtonTokens, KiSpinnerTokens, KiPlanStepTokens],
};

it('S1 S4 shows the step title and outcome and discloses detail with its expanded state', async () => {
  await renderThemed(
    <KiPlanStep text={undefined} state="failed" detail="Check the inputs">
      Read
    </KiPlanStep>,
    options,
  );
  const summary = screen.getByRole('button', { name: 'Read Failed' });
  expect(screen.getByText('Failed')).toBeOnTheScreen();
  expect(hosts('RNSVGSvgView')).toHaveLength(2);
  expect(screen.queryByText('Check the inputs')).toBeNull();
  await fireEvent.press(summary);
  expect(summary.props.accessibilityState).toMatchObject({ expanded: true });
  expect(screen.getByText('Check the inputs')).toBeOnTheScreen();
});

it('S1 S4 presents pending, running, completed and skipped status marks', async () => {
  await renderThemed(
    <>
      <KiPlanStep state="pending" text="Pending" />
      <KiPlanStep state="running" text="Running" />
      <KiPlanStep state="done" text="Completed" />
      <KiPlanStep state="skipped" text="Skipped" />
    </>,
    { ...options, theme: reducedMotionTheme },
  );
  expect(screen.getByText('To do')).toBeOnTheScreen();
  expect(screen.getByText('Done')).toBeOnTheScreen();
  expect(
    hosts('View').some(
      (node) => styles(node).borderColor === '#86827b' && styles(node).borderWidth === 1,
    ),
  ).toBe(true);
  expect(hosts('RNSVGCircle').length).toBeGreaterThanOrEqual(2);
  expect(hosts('RNSVGSvgView').length).toBeGreaterThanOrEqual(3);
});
