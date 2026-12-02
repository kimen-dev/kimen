// @native:ki-status
// @spec:021-ki-status
import { expect, it, jest } from '@jest/globals';
import { isHiddenFromAccessibility, screen } from '@testing-library/react-native';
import { Animated } from 'react-native';
import { KiStatus } from '@kimen/react-native/ki-status';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { tokens } from '@kimen/react-native/theme/onmars/ki-status';
import { selectNativeTheme as material } from '@kimen/react-native/theme/material3';
import { tokens as materialStatus } from '@kimen/react-native/theme/material3/ki-status';
import { first, hosts, renderThemed, styles, themed } from './support.js';

const options = { groups: [tokens], scheme: 'light' as const };
const dot = (name = 'Online') => screen.getByRole('image', { name });

it('S1 S3 S4 S5 S6 S7 applies tone and ring while exposing only the supplied status name', async () => {
  const view = await renderThemed(<KiStatus label="Online" tone="success" ring />, options);
  expect(styles(dot())).toMatchObject({
    backgroundColor: tokens.select({})['ki-status-success-color'],
    boxShadow: [
      expect.objectContaining({
        spreadDistance: tokens.select({})['ki-status-ring-width'],
        color: tokens.select({})['ki-status-ring-color'],
      }),
    ],
  });
  expect(dot().props.focusable).toBe(false);
  await view.rerender(themed(<KiStatus label="Build failing" tone="danger" />, options));
  expect(styles(dot('Build failing')).backgroundColor).toBe(
    tokens.select({})['ki-status-danger-color'],
  );
  await view.rerender(themed(<KiStatus tone={'unknown' as 'danger'} />, options));
  expect(screen.queryByRole('image')).toBeNull();
  const neutral = first(
    hosts('View').filter(
      (node) => styles(node).backgroundColor === tokens.select({})['ki-status-neutral-color'],
    ),
  );
  expect(isHiddenFromAccessibility(neutral)).toBe(true);
});

it('S8 S9 projects Material 3 geometry and dark Onmars ink', async () => {
  const view = await renderThemed(<KiStatus label="Online" ring />, {
    theme: material,
    groups: [materialStatus],
  });
  expect(styles(dot())).toMatchObject({
    width: materialStatus.select({})['ki-status-size'],
    backgroundColor: materialStatus.select({})['ki-status-neutral-color'],
    boxShadow: [
      expect.objectContaining({ color: materialStatus.select({})['ki-status-ring-color'] }),
    ],
  });
  await view.rerender(themed(<KiStatus label="Online" />, { ...options, scheme: 'dark' }));
  expect(styles(dot()).backgroundColor).toBe(
    tokens.select({ scheme: 'dark' })['ki-status-neutral-color'],
  );
});

it('S10 crossfades outgoing paint without moving the dot and skips motion when requested', async () => {
  const timing = jest.spyOn(Animated, 'timing');
  const view = await renderThemed(<KiStatus label="Online" tone="success" />, options);
  const extent = styles(dot()).width;
  await view.rerender(themed(<KiStatus label="Online" tone="danger" ring />, options));
  expect(timing).toHaveBeenCalledWith(
    expect.anything(),
    expect.objectContaining({ useNativeDriver: true }),
  );
  expect(styles(dot())).toMatchObject({
    width: extent,
    height: extent,
    backgroundColor: tokens.select({})['ki-status-danger-color'],
  });
  timing.mockClear();
  await view.rerender(
    themed(<KiStatus label="Online" tone="success" />, {
      ...options,
      theme: (settings) => selectNativeTheme({ ...settings, reducedMotion: true }),
    }),
  );
  expect(timing).not.toHaveBeenCalled();
  expect(styles(dot()).backgroundColor).toBe(tokens.select({})['ki-status-success-color']);
});
