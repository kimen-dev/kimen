// @native:ki-plan
// @spec:212-ki-plan
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { activateWithAndroidKeyboard } from './keyboard-support.js';
import {
  announce,
  controlPaint,
  hosts,
  materialGroups,
  renderThemed,
  styles,
  themed,
} from './support.js';
import { KiPlan } from '@kimen/react-native/ki-plan';
import { KiPlanStep } from '@kimen/react-native/ki-plan-step';
import { tokens as KiButtonTokens } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens as KiIconTokens } from '@kimen/react-native/theme/onmars/ki-icon';
import { tokens as KiIconButtonTokens } from '@kimen/react-native/theme/onmars/ki-icon-button';
import { tokens as KiSpinnerTokens } from '@kimen/react-native/theme/onmars/ki-spinner';
import { tokens as KiPlanTokens } from '@kimen/react-native/theme/onmars/ki-plan';
import { tokens as KiPlanStepTokens } from '@kimen/react-native/theme/onmars/ki-plan-step';

import { selectNativeTheme as material } from '@kimen/react-native/theme/material3';
import { tokens as mdPlan } from '@kimen/react-native/theme/material3/ki-plan';
import { tokens as mdPlanStep } from '@kimen/react-native/theme/material3/ki-plan-step';

const options = {
  groups: [
    KiButtonTokens,
    KiIconTokens,
    KiIconButtonTokens,
    KiSpinnerTokens,
    KiPlanTokens,
    KiPlanStepTokens,
  ],
};

it('S1 S3 S4 S5 carries ordered progress and announces a new running step', async () => {
  const spoken = announce();
  const view = await renderThemed(
    <KiPlan
      heading="Migration"
      steps={[
        { text: 'Read', state: 'done' },
        { text: 'Chart', state: 'pending' },
      ]}
    />,
    {
      ...options,
      tokens: { 'ki-plan-bg': '#222244' },
    },
  );
  expect(screen.getByText('1 of 2 done')).toBeOnTheScreen();
  expect(
    screen.getByRole('progressbar', { name: 'Plan progress' }).props.accessibilityValue,
  ).toMatchObject({ now: 1, max: 2 });
  expect(hosts('View').some((node) => styles(node).backgroundColor === '#222244')).toBe(true);
  await view.rerender(
    themed(
      <KiPlan stepsJson='[{"text":"Read","state":"failed"},{"text":"Chart","state":"running"}]' />,
      options,
    ),
  );
  expect(spoken).toHaveBeenCalledWith('Running: Chart (2/2)', { queue: true });
  await view.rerender(
    themed(
      <KiPlan>
        <KiPlanStep text={undefined} state="failed">
          Read
        </KiPlanStep>
        <KiPlanStep text={undefined} state="skipped">
          Chart
        </KiPlanStep>
      </KiPlan>,
      options,
    ),
  );
  expect(screen.getByText('Failed')).toBeOnTheScreen();
  expect(screen.getByText('Skipped')).toBeOnTheScreen();
});

it.each(['Enter', 'Space'] as const)(
  'S2 approves a valid proposed plan through Android %s',
  async (key) => {
    jest.replaceProperty(Platform, 'OS', 'android');
    const active = '#126720';
    const theme = { ...options, tokens: { 'ki-button-primary-neutral-active-bg': active } };
    const onKiPlanApprove = jest.fn();
    const view = await renderThemed(
      <KiPlan
        heading="Migration"
        state="proposed"
        stepsJson='[{"text":"wrong"}]'
        onKiPlanApprove={onKiPlanApprove}
      />,
      theme,
    );
    expect(screen.queryByRole('button', { name: 'Approve Migration' })).toBeNull();
    await view.rerender(
      themed(
        <KiPlan
          heading="Migration"
          state="proposed"
          steps={[{ text: 'Read', state: 'pending' }]}
          onKiPlanApprove={onKiPlanApprove}
        />,
        theme,
      ),
    );
    await activateWithAndroidKeyboard(
      screen.getByRole('button', { name: 'Approve Migration' }),
      key,
      active,
    );
    expect(onKiPlanApprove.mock.calls).toEqual([[{ heading: 'Migration' }]]);
  },
);

it('derives approval elevation from the Material 3 rest and press shadows on API 24', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  jest.spyOn(Platform, 'Version', 'get').mockReturnValue(24);
  const shadow = {
    offsetX: 0,
    offsetY: -7,
    blurRadius: 2,
    spreadDistance: 0,
    color: '#000000',
    inset: false,
  };
  await renderThemed(
    <KiPlan heading="Migration" state="proposed" steps={[{ text: 'Read', state: 'pending' }]} />,
    {
      theme: material,
      groups: [...materialGroups, mdPlan, mdPlanStep],
      tokens: {
        'ki-button-primary-rest-shadow': [shadow, { ...shadow, blurRadius: 18, inset: true }],
        'ki-button-primary-active-shadow': [{ ...shadow, blurRadius: 9 }],
      },
    },
  );
  const approve = screen.getByRole('button', { name: 'Approve Migration' });
  expect(controlPaint(approve)).toMatchObject({ elevation: 7, boxShadow: undefined });
  await fireEvent(approve, 'pressIn');
  expect(controlPaint(approve)).toMatchObject({ elevation: 9, boxShadow: undefined });
});
