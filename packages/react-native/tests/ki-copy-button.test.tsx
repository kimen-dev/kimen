// @native:ki-copy-button
// @spec:086-ki-copy-button
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { announce, hosts, renderThemed, styles, svgHost, themed } from './support.js';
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

it('S11 uses quaternary paint in both brands and schemes', async () => {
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
      const copy = screen.getByRole('button', { name: 'Copy' });
      const reference = screen.getByRole('button', { name: 'Reference' });
      const face = (control: typeof copy) =>
        styles(
          control.children.find((child) => typeof child !== 'string') as Parameters<
            typeof styles
          >[0],
        );
      const ink = () => svgHost().props.color;
      const rest = face(copy);
      await fireEvent(copy, 'pointerEnter', { nativeEvent: { pointerType: 'mouse' } });
      expect(face(copy)).not.toEqual(rest);
      await fireEvent(reference, 'pointerEnter', { nativeEvent: { pointerType: 'mouse' } });
      expect(face(copy)).toMatchObject({
        backgroundColor: face(reference).backgroundColor,
        borderColor: face(reference).borderColor,
        boxShadow: face(reference).boxShadow,
      });
      expect(ink()).toBe(styles(screen.getByText('Reference')).color);
      await fireEvent(copy, 'pointerLeave', { nativeEvent: { pointerType: 'mouse' } });
      await fireEvent(reference, 'pointerLeave', { nativeEvent: { pointerType: 'mouse' } });
      for (const event of [undefined, 'pressIn', 'pressOut']) {
        if (event) {
          await fireEvent(screen.getByRole('button', { name: 'Copy' }), event);
          await fireEvent(screen.getByRole('button', { name: 'Reference' }), event);
        }
        const paint = (name: string) =>
          styles(
            screen
              .getByRole('button', { name })
              .children.find((x) => typeof x !== 'string') as Parameters<typeof styles>[0],
          );
        expect(paint('Copy')).toMatchObject({
          backgroundColor: paint('Reference').backgroundColor,
          borderColor: paint('Reference').borderColor,
          boxShadow: paint('Reference').boxShadow,
        });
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
