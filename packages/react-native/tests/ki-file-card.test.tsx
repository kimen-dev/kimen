// @native:ki-file-card
// @spec:213-ki-file-card
import { KiFileCard } from '@kimen/react-native/ki-file-card';
import { tokens } from '@kimen/react-native/theme/onmars/ki-file-card';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { announce, hosts, renderThemed, styles, themed } from './support.js';

import { tokens as progress } from '@kimen/react-native/theme/onmars/ki-progress';
import { tokens as button } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens as iconButton } from '@kimen/react-native/theme/onmars/ki-icon-button';
import { tokens as spinner } from '@kimen/react-native/theme/onmars/ki-spinner';
const options = { groups: [tokens, progress, button, iconButton, spinner] };
const file = { name: 'q3-runs.csv', type: 'CSV', size: 1468006, locale: 'en-US' };

it('S1 S5 shows identity on a themed surface and keeps unsafe thumbnails out of native Image', async () => {
  await renderThemed(<KiFileCard {...file} thumbnail="javascript:invalid" />, {
    ...options,
    tokens: { 'ki-file-card-bg': '#112233' },
  });
  expect(screen.getByText(file.name)).toBeOnTheScreen();
  expect(screen.getByText('CSV · 1.5 MB')).toBeOnTheScreen();
  expect(hosts('Image')).toHaveLength(0);
  expect(hosts('View').some((view) => styles(view).backgroundColor === '#112233')).toBe(true);
});

it('S2 dispatches the named removal once through the platform action', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const remove = jest.fn();
  await renderThemed(<KiFileCard {...file} action="remove" onKiFileAction={remove} />, options);
  await fireEvent(screen.getByRole('button', { name: 'Remove q3-runs.csv' }), 'accessibilityTap');
  expect(remove).toHaveBeenCalledTimes(1);
  expect(remove).toHaveBeenCalledWith({ name: file.name, action: 'remove' });
});

it('S3 S4 updates the named progress and announces a supplied failure on the mounted card', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const speak = announce();
  const view = await renderThemed(<KiFileCard {...file} state="uploading" />, options);
  await view.rerender(themed(<KiFileCard {...file} state="uploading" progress={64} />, options));
  expect(
    screen.getByRole('progressbar', { name: 'Uploading q3-runs.csv' }).props.accessibilityValue,
  ).toEqual({ min: 0, max: 100, now: 64 });
  expect(speak).toHaveBeenCalledWith('Uploading · 64%', { queue: true });
  await view.rerender(
    themed(<KiFileCard {...file} state="error" errorLabel="Network interrupted" />, options),
  );
  expect(screen.getByText('Network interrupted')).toBeOnTheScreen();
  expect(speak).toHaveBeenLastCalledWith('Network interrupted', { queue: true });
});

it('S1 S2 delegates open and download independently and falls back when a thumbnail fails', async () => {
  const open = jest.fn();
  const download = jest.fn();
  await renderThemed(
    <KiFileCard
      {...file}
      thumbnail="https://example.org/a.png"
      onOpen={open}
      action="download"
      onKiFileAction={download}
    />,
    options,
  );
  expect(hosts('Image')).toHaveLength(1);
  const image = hosts('Image')[0];
  if (!image) throw new Error('Expected the thumbnail');
  await fireEvent(image, 'error');
  expect(hosts('Image')).toHaveLength(0);
  await fireEvent.press(screen.getByRole('button', { name: 'Open q3-runs.csv' }));
  expect(open).toHaveBeenCalledTimes(1);
  expect(open).toHaveBeenCalledWith({ name: file.name });
  await fireEvent.press(screen.getByRole('button', { name: 'Download q3-runs.csv' }));
  expect(download).toHaveBeenCalledTimes(1);
  expect(download).toHaveBeenCalledWith({ name: file.name, action: 'download' });
});
