// @native:ki-file-card
// @spec:213-ki-file-card
import { formContrast } from '../src/form-contrast.js';
import { KiFileCard } from '@kimen/react-native/ki-file-card';
import { tokens } from '@kimen/react-native/theme/onmars/ki-file-card';
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { Blob as NodeBlob, Buffer } from 'node:buffer';
import { Platform } from 'react-native';
import { announce, first, hosts, renderThemed, styles, themed } from './support.js';
import { themeGroups, themeProfiles, themeSelector } from './theme-support.js';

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
  expect(
    screen.getByRole('progressbar', { name: 'Uploading q3-runs.csv' }).props.accessibilityValue,
  ).toBeUndefined();
  expect(styles(screen.getByTestId('kimen-progress-fill')).width).toBe('40%');
  await view.rerender(themed(<KiFileCard {...file} state="uploading" progress={64} />, options));
  expect(
    screen.getByRole('progressbar', { name: 'Uploading q3-runs.csv' }).props.accessibilityValue,
  ).toEqual({ min: 0, max: 100, now: 64 });
  expect(styles(screen.getByTestId('kimen-progress-fill')).width).toBe('64%');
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

const profiles = themeProfiles.map((profile) => ({ ...profile, reducedMotion: true }));

it.each(profiles)(
  'S2 paints a visible download indicator with reduced motion in %o',
  async (profile) => {
    const groups = themeGroups(profile.name, 'ki-file-card', 'ki-button', 'ki-progress');
    const theme = themeSelector(profile.name)(profile);
    const surface = String(first(groups).select(profile)['ki-file-card-bg']);
    const page = theme.tokens['ki-surface-base'];
    await renderThemed(<KiFileCard {...file} action="download" />, {
      groups,
      theme: () => theme,
    });
    const download = () => screen.getByRole('button', { name: 'Download q3-runs.csv' });
    const marks = () =>
      download().queryAll((node) => typeof styles(node).outlineColor === 'string');
    expect(marks()).toHaveLength(0);
    await fireEvent(download(), 'pressIn');
    const pressed = styles(first(marks()));
    expect(pressed.transform).toBeUndefined();
    expect(formContrast(String(pressed.outlineColor), surface, page)).toBeGreaterThanOrEqual(3);
    await fireEvent(download(), 'pressOut');
    expect(marks()).toHaveLength(0);
  },
);

it('S3 S4 exposes live upload progress and failure on Android without a hardware stop', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const view = await renderThemed(
    <KiFileCard {...file} state="uploading" progress={64} />,
    options,
  );
  const indicator = screen.getByLabelText('Uploading q3-runs.csv');
  expect(indicator.props.accessibilityValue).toEqual({ min: 0, max: 100, now: 64 });
  expect(indicator.props).toMatchObject({ focusable: false, screenReaderFocusable: true });
  expect(indicator.props.accessible).not.toBe(true);
  expect(screen.getByText('Uploading · 64%').props.accessibilityLiveRegion).toBe('polite');
  await view.rerender(
    themed(<KiFileCard {...file} state="error" errorLabel="Network interrupted" />, options),
  );
  expect(screen.getByText('Network interrupted').props.accessibilityLiveRegion).toBe('polite');
  expect(screen.queryByLabelText('Uploading q3-runs.csv')).toBeNull();
});

it('S6 S7 reads a host Blob for native Image and drops failed and stale previews', async () => {
  const readers: { onload: (() => void) | null; result: string | null; abort: () => void }[] = [];
  const read = jest.fn<(blob: Blob) => void>();
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'FileReader');
  Object.defineProperty(globalThis, 'FileReader', {
    configurable: true,
    value: class {
      onload: (() => void) | null = null;
      result: string | null = null;
      abort = jest.fn();
      readAsDataURL = read;
      constructor() {
        readers.push(this);
      }
    },
  });
  const png =
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGMQbzzyHwAEawJc7p8AbQAAAABJRU5ErkJggg==';
  const bytes = Uint8Array.from(Buffer.from(png, 'base64'));
  const firstBlob = new NodeBlob([bytes], { type: 'image/png' });
  const secondBlob = new NodeBlob([bytes], { type: 'IMAGE/PNG' });
  // The Jest Blob lowercases MIME types. React Native's Blob preserves them.
  Object.defineProperty(secondBlob, 'type', { value: 'IMAGE/PNG' });
  try {
    const view = await renderThemed(<KiFileCard {...file} thumbnailBlob={firstBlob} />, options);
    expect(read).toHaveBeenLastCalledWith(firstBlob);
    const previousLoad = readers[0]?.onload;
    await view.rerender(themed(<KiFileCard {...file} thumbnailBlob={secondBlob} />, options));
    expect(readers[0]?.abort).toHaveBeenCalledTimes(1);
    expect(read.mock.calls.at(-1)?.[0]).toBe(secondBlob);
    const [previous, active] = readers;
    if (!previous || !active) throw new Error('Missing native image reads');
    const uri = `data:image/png;base64,${png}`;
    await act(() => {
      active.result = uri;
      active.onload?.();
      previous.result = 'data:image/png;base64,Zmlyc3Q=';
      previousLoad?.();
    });
    const image = first(hosts('Image'));
    expect(image).toHaveProp('source', { uri });
    expect(hosts('RNSVGSvgView')).toHaveLength(0);
    await fireEvent(image, 'error');
    expect(hosts('Image')).toHaveLength(0);
    expect(hosts('RNSVGSvgView')).toHaveLength(1);
    await view.rerender(
      themed(
        <KiFileCard
          {...file}
          thumbnailBlob={secondBlob}
          thumbnail="https://example.org/rotated.png"
        />,
        options,
      ),
    );
    expect(hosts('Image')).toHaveLength(0);
    expect(hosts('RNSVGSvgView')).toHaveLength(1);
    expect(read).toHaveBeenCalledTimes(2);
    read.mockImplementationOnce(() => {
      throw new Error('Blob read failed');
    });
    await view.rerender(themed(<KiFileCard {...file} thumbnailBlob={firstBlob} />, options));
    expect(read).toHaveBeenLastCalledWith(firstBlob);
    expect(hosts('Image')).toHaveLength(0);
    expect(hosts('RNSVGSvgView')).toHaveLength(1);
    await view.rerender(themed(<KiFileCard {...file} thumbnail="blob:local" />, options));
    expect(hosts('Image')).toHaveLength(0);
  } finally {
    if (descriptor) Object.defineProperty(globalThis, 'FileReader', descriptor);
    else Reflect.deleteProperty(globalThis, 'FileReader');
  }
});

it('S2 paints a Material 3 removal control with its outlined circular action', async () => {
  const theme = themeSelector('material3');
  await renderThemed(<KiFileCard {...file} action="remove" />, {
    theme,
    groups: themeGroups(
      'material3',
      'ki-file-card',
      'ki-button',
      'ki-progress',
      'ki-icon-button',
      'ki-icon',
    ),
  });
  const remove = screen.getByRole('button', { name: 'Remove q3-runs.csv' });
  expect(styles(remove)).toMatchObject({ minWidth: 44, minHeight: 44 });
  expect(
    remove.queryAll(
      (node) => styles(node).borderWidth === 1 && styles(node).borderColor === '#b69df8',
    ).length,
  ).toBeGreaterThan(0);
});
