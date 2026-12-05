// @native:ki-copy-button
// @spec:086-ki-copy-button
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { Platform } from 'react-native';

import { dispatchPointer, enablePressabilityPointerHover } from './pointer-support.js';
import {
  announce,
  controlPaint,
  hosts,
  paint,
  renderThemed,
  styles,
  svgHost,
  themed,
} from './support.js';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { selectNativeTheme as material } from '@kimen/react-native/theme/material3';
import { KiCopyButton } from '@kimen/react-native/ki-copy-button';
import '@kimen/react-native/icons/circle';
import { KiButton } from '@kimen/react-native/ki-button';
import { tokens as KiButtononmars } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens as KiIcononmars } from '@kimen/react-native/theme/onmars/ki-icon';
import { tokens as KiIconButtononmars } from '@kimen/react-native/theme/onmars/ki-icon-button';
import { tokens as KiSpinneronmars } from '@kimen/react-native/theme/onmars/ki-spinner';
import { tokens as KiCopyButtononmars } from '@kimen/react-native/theme/onmars/ki-copy-button';
import { tokens as KiButtonmaterial3 } from '@kimen/react-native/theme/material3/ki-button';
import { tokens as KiIconmaterial3 } from '@kimen/react-native/theme/material3/ki-icon';
import { tokens as KiIconButtonmaterial3 } from '@kimen/react-native/theme/material3/ki-icon-button';
import { tokens as KiSpinnermaterial3 } from '@kimen/react-native/theme/material3/ki-spinner';
import { tokens as KiCopyButtonmaterial3 } from '@kimen/react-native/theme/material3/ki-copy-button';

const themes = [
  [
    selectNativeTheme,
    [KiButtononmars, KiIcononmars, KiIconButtononmars, KiSpinneronmars, KiCopyButtononmars],
  ],
  [
    material,
    [
      KiButtonmaterial3,
      KiIconmaterial3,
      KiIconButtonmaterial3,
      KiSpinnermaterial3,
      KiCopyButtonmaterial3,
    ],
  ],
] as const;
const options = { groups: themes[0][1] };

it('S1 S2 S3 S5 S6 S13 writes the latest exact value once per activation and keeps its label', async () => {
  const writeClipboard = jest.fn<(value: string) => Promise<void>>().mockResolvedValue(undefined);
  const onKiCopy = jest.fn();
  const view = await renderThemed(
    <KiCopyButton label="Copy token" value="old" {...{ writeClipboard, onKiCopy }} />,
    options,
  );
  await view.rerender(
    themed(
      <KiCopyButton value={'  fresh-token\n'} {...{ writeClipboard, onKiCopy }}>
        Copy token
      </KiCopyButton>,
      options,
    ),
  );
  const button = screen.getByRole('button', { name: 'Copy token' });
  await fireEvent(button, 'accessibilityTap');
  expect(writeClipboard).toHaveBeenCalledTimes(1);
  expect(writeClipboard).toHaveBeenCalledWith('  fresh-token\n');
  expect(onKiCopy).toHaveBeenCalledWith({ value: '  fresh-token\n' });
  expect(screen.getByRole('button', { name: 'Copy token' })).toBeOnTheScreen();
});

it('S4 S14 reports an unavailable or throwing writer and announces its failure', async () => {
  const onKiCopyError = jest.fn();
  const spoken = announce();
  const view = await renderThemed(
    <KiCopyButton value="token" onKiCopyError={onKiCopyError} />,
    options,
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Copy' }));
  expect(onKiCopyError).toHaveBeenCalledTimes(1);
  expect(spoken).toHaveBeenCalledWith("Couldn't copy", { queue: true });
  await view.rerender(
    themed(
      <KiCopyButton
        value="token"
        onKiCopyError={onKiCopyError}
        writeClipboard={() => {
          throw new Error('denied');
        }}
      />,
      options,
    ),
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Copy' }));
  expect(onKiCopyError).toHaveBeenCalledTimes(2);
  expect(spoken).toHaveBeenCalledTimes(2);
});

it('S7 S9 applies success ink and resets the feedback at the shared deadline', async () => {
  jest.useFakeTimers();
  try {
    const view = await renderThemed(
      <KiCopyButton value="saved" writeClipboard={() => undefined} />,
      {
        ...options,
        tokens: { 'ki-copy-button-success-fg': '#007744' },
      },
    );
    const ink = () => svgHost().props.color;
    const before = ink();
    await fireEvent.press(screen.getByRole('button', { name: 'Copy' }));
    expect(ink()).not.toBe(before);
    await act(() => {
      jest.advanceTimersByTime(1500);
    });
    expect(ink()).toBe(before);
    await view.unmount();
  } finally {
    jest.useRealTimers();
  }
});

it('S11 matches quaternary rest, hover and press paint in both brands and schemes', async () => {
  enablePressabilityPointerHover();
  const view = await renderThemed(<KiCopyButton />, options);
  for (const [theme, groups] of themes) {
    for (const scheme of ['light', 'dark'] as const) {
      await view.rerender(
        themed(
          <>
            <KiCopyButton />
            <KiButton variant="quaternary">Reference</KiButton>
          </>,
          { theme, groups, scheme },
        ),
      );
      const copy = () => screen.getByRole('button', { name: 'Copy' });
      const reference = () => screen.getByRole('button', { name: 'Reference' });
      const restFill = controlPaint(copy()).backgroundColor;
      const buttonTokens = groups[0].select({ scheme });
      await dispatchPointer(copy(), 'pointerEnter', 'touch');
      expect(controlPaint(copy()).backgroundColor).toBe(restFill);
      for (const event of [undefined, 'pointerEnter', 'pointerLeave', 'pressIn', 'pressOut']) {
        if (event === 'pointerEnter' || event === 'pointerLeave') {
          await dispatchPointer(copy(), event, 'mouse');
          await dispatchPointer(reference(), event, 'mouse');
        } else if (event) {
          await fireEvent(copy(), event);
          await fireEvent(reference(), event);
        }
        const { backgroundColor, borderColor, boxShadow } = controlPaint(reference());
        expect(controlPaint(copy())).toMatchObject({ backgroundColor, borderColor, boxShadow });
        expect(paint(svgHost().props.color)).toEqual(
          paint(styles(screen.getByText('Reference')).color),
        );
        if (event === 'pointerEnter') {
          expect(backgroundColor).not.toBe(restFill);
          expect(backgroundColor).toBe(buttonTokens['ki-button-quaternary-neutral-hover-bg']);
          expect(borderColor).toBe(buttonTokens['ki-button-quaternary-neutral-hover-border']);
          expect(boxShadow).toEqual(buttonTokens['ki-button-quaternary-hover-shadow']);
          expect(styles(screen.getByText('Reference')).color).toBe(
            buttonTokens['ki-button-quaternary-neutral-hover-fg'],
          );
        }
        if (event === 'pointerLeave') expect(backgroundColor).toBe(restFill);
      }
    }
  }
});

it('S12 shows a registered resting glyph and replaces it with the feedback check', async () => {
  const writeClipboard = jest.fn<(value: string) => Promise<void>>().mockResolvedValue(undefined);
  const props = { iconName: 'circle', value: '/status', label: 'Copy path', writeClipboard };
  await renderThemed(<KiCopyButton {...props} feedbackDuration={0} />, options);
  const button = screen.getByRole('button', { name: 'Copy path' });
  expect(hosts('RNSVGCircle')).toHaveLength(1);
  expect(hosts('RNSVGPath')).toHaveLength(0);

  await fireEvent.press(button);
  expect(hosts('RNSVGCircle')).toHaveLength(0);
  expect(hosts('RNSVGPath')).toHaveLength(1);
  expect(writeClipboard).toHaveBeenCalledWith('/status');
  expect(screen.getByRole('button', { name: 'Copy path' })).toBeOnTheScreen();
});

it.each(['light', 'dark'] as const)(
  'S11 keeps the default Material 3 copy button flat on Android API 24 in %s mode',
  async (scheme) => {
    jest.replaceProperty(Platform, 'OS', 'android');
    jest.spyOn(Platform, 'Version', 'get').mockReturnValue(24);
    await renderThemed(<KiCopyButton />, { theme: material, groups: themes[1][1], scheme });
    const copy = screen.getByRole('button', { name: 'Copy' });
    expect(controlPaint(copy)).toMatchObject({ elevation: undefined, boxShadow: undefined });
    await fireEvent(copy, 'pressIn');
    expect(controlPaint(copy)).toMatchObject({ elevation: undefined, boxShadow: undefined });
  },
);
