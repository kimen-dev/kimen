import { KiButton } from '@kimen/react-native/ki-button';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { controlPaint, renderThemed } from './support.js';

const hover = '#223344';
const tokens = { 'ki-button-quaternary-neutral-hover-bg': hover };

it.each(['android', 'ios'] as const)(
  'keeps touch activation and focus feedback on a stock %s host without pointer delivery',
  async (platform) => {
    jest.replaceProperty(Platform, 'OS', platform);
    const onClick = jest.fn();
    await renderThemed(
      <KiButton variant="quaternary" onClick={onClick}>
        Save
      </KiButton>,
      { tokens },
    );
    const button = screen.getByRole('button', { name: 'Save' });

    await fireEvent(button, 'focus');
    expect(controlPaint(button).outlineWidth).toBeGreaterThan(0);
    expect(controlPaint(button).backgroundColor).not.toBe(hover);
    await fireEvent.press(button);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(controlPaint(button).backgroundColor).not.toBe(hover);
  },
);

it.each(['mouse', 'pen'])(
  'uses direct %s pointer events delivered by an opted-in host even when Pressability owns hover',
  async (pointerType) => {
    const flags = jest.requireActual<{
      shouldPressibilityUseW3CPointerEventsForHover: () => boolean;
    }>('react-native/src/private/featureflags/ReactNativeFeatureFlags');
    jest.spyOn(flags, 'shouldPressibilityUseW3CPointerEventsForHover').mockReturnValue(true);
    const onClick = jest.fn();
    await renderThemed(
      <KiButton variant="quaternary" onClick={onClick}>
        Save
      </KiButton>,
      { tokens },
    );
    const button = screen.getByRole('button', { name: 'Save' });
    const rest = controlPaint(button).backgroundColor;

    await fireEvent(button, 'pointerEnterCapture', {
      target: 2,
      currentTarget: 1,
      nativeEvent: { pointerType },
    });
    await fireEvent(button, 'pointerEnterCapture', {
      target: 1,
      currentTarget: 1,
      nativeEvent: { pointerType: 'touch' },
    });
    expect(controlPaint(button).backgroundColor).toBe(rest);

    const pointer = { target: 1, currentTarget: 1, nativeEvent: { pointerType } };
    await fireEvent(button, 'pointerEnterCapture', pointer);
    expect(controlPaint(button).backgroundColor).toBe(hover);
    expect(onClick).not.toHaveBeenCalled();
    await fireEvent(button, 'pointerLeaveCapture', pointer);
    expect(controlPaint(button).backgroundColor).toBe(rest);
  },
);
