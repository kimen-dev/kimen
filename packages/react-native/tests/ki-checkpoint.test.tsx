// @native:ki-checkpoint
// @spec:210-ki-checkpoint
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { themeGroups } from './theme-support.js';
import { activateWithAndroidKeyboard } from './keyboard-support.js';
import { controlPaint, hosts, renderThemed, styles } from './support.js';
import { KiCheckpoint } from '@kimen/react-native/ki-checkpoint';
import { tokens as KiButtonTokens } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens as KiIconTokens } from '@kimen/react-native/theme/onmars/ki-icon';
import { tokens as KiIconButtonTokens } from '@kimen/react-native/theme/onmars/ki-icon-button';
import { tokens as KiSpinnerTokens } from '@kimen/react-native/theme/onmars/ki-spinner';
import { tokens as KiCheckpointTokens } from '@kimen/react-native/theme/onmars/ki-checkpoint';

import { selectNativeTheme as material } from '@kimen/react-native/theme/material3';

const options = {
  groups: [KiButtonTokens, KiIconTokens, KiIconButtonTokens, KiSpinnerTokens, KiCheckpointTokens],
};

it('S1 S4 S5 exposes checkpoint name, time and themed text independently of Restore', async () => {
  await renderThemed(
    <KiCheckpoint label="Before edits" time="14:02" checkpointId="c42" restorable />,
    {
      ...options,
      tokens: { 'ki-checkpoint-fg': '#223344' },
    },
  );
  expect(screen.getByRole('text', { name: 'Before edits' })).toBeOnTheScreen();
  expect(screen.getByText('14:02')).toBeOnTheScreen();
  expect(styles(screen.getByText('Before edits')).color).toBe('#223344');
  expect(screen.getByRole('button', { name: 'Restore' })).toBeOnTheScreen();
  expect(styles(screen.getByText('Before edits'))).toMatchObject({ fontWeight: 700, fontSize: 11 });
  expect(styles(screen.getByText('14:02')).fontWeight).toBe(700);
  expect(hosts('RNSVGLine')).toHaveLength(2);
  expect(hosts('RNSVGLine').every((line) => line.props.strokeDasharray !== undefined)).toBe(true);
  expect(hosts('RNSVGSvgView')).toHaveLength(4);
});

it('S3 confirms once or cancels an inline decision without changing the host', async () => {
  const onKiRestore = jest.fn();
  await renderThemed(
    <KiCheckpoint
      label="Before edits"
      checkpointId="c42"
      restorable
      consequence="Undoes changes"
      details="Changed files"
      onKiRestore={onKiRestore}
    />,
    options,
  );
  const trigger = screen.getByRole('button', { name: 'Restore' });
  await fireEvent(trigger, 'accessibilityTap');
  expect(screen.getByText('Restore this checkpoint?')).toBeOnTheScreen();
  expect(screen.getByText('Changed files')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));
  expect(onKiRestore).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Restore' })).toBeOnTheScreen();
  await fireEvent.press(trigger);
  const [, confirm] = screen.getAllByRole('button', { name: 'Restore' });
  if (!confirm) throw new Error('Expected the confirmation action');
  await fireEvent(confirm, 'accessibilityTap');
  expect(onKiRestore.mock.calls).toEqual([[{ id: 'c42' }]]);
  expect(screen.queryByText('Restore this checkpoint?')).toBeNull();
});

it.each(['Enter', 'Space'] as const)(
  'S2 opens and confirms restoration through Android %s',
  async (key) => {
    jest.replaceProperty(Platform, 'OS', 'android');
    const restore = jest.fn();
    const active = '#8B2318';
    await renderThemed(
      <KiCheckpoint label="Before edits" checkpointId="c42" restorable onKiRestore={restore} />,
      {
        ...options,
        tokens: {
          'ki-button-quaternary-neutral-active-bg': active,
          'ki-button-primary-danger-active-bg': active,
        },
      },
    );
    await activateWithAndroidKeyboard(screen.getByRole('button', { name: 'Restore' }), key, active);
    expect(restore).not.toHaveBeenCalled();
    const [, confirm] = screen.getAllByRole('button', { name: 'Restore' });
    if (!confirm) throw new Error('Expected the confirmation action');
    await activateWithAndroidKeyboard(confirm, key, active);
    expect(restore.mock.calls).toEqual([[{ id: 'c42' }]]);
    expect(screen.queryByText('Restore this checkpoint?')).toBeNull();
  },
);

it('derives confirmation elevation from Material 3 shadows on API 27', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  jest.spyOn(Platform, 'Version', 'get').mockReturnValue(27);
  const shadow = {
    offsetX: 0,
    offsetY: 3,
    blurRadius: 11,
    spreadDistance: 0,
    color: '#000000',
    inset: false,
  };
  await renderThemed(<KiCheckpoint label="Before edits" checkpointId="c42" restorable />, {
    theme: material,
    scheme: 'dark',
    groups: themeGroups(
      'material3',
      'ki-button',
      'ki-icon',
      'ki-icon-button',
      'ki-spinner',
      'ki-checkpoint',
    ),
    tokens: { 'ki-button-primary-rest-shadow': [shadow] },
  });
  await fireEvent.press(screen.getByRole('button', { name: 'Restore' }));
  expect(screen.getByText('Restore this checkpoint?')).toBeOnTheScreen();
  const [, confirm] = screen.getAllByRole('button', { name: 'Restore' });
  if (!confirm) throw new Error('Expected the confirmation action');
  expect(controlPaint(confirm)).toMatchObject({ elevation: 11, boxShadow: undefined });
});
