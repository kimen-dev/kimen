// @native:ki-calendar
// @spec:234-ki-calendar
import { expect, it, jest } from '@jest/globals';
import { KiCalendar } from '@kimen/react-native/ki-calendar';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { tokens as calendar } from '@kimen/react-native/theme/onmars/ki-calendar';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderData } from './data-support.js';
import { state, styles } from './support.js';

it('S5 distinguishes today from the selected date and keeps its outline when selected', async () => {
  jest.useFakeTimers({ now: new Date(2026, 10, 19, 12) });
  try {
    await renderData(<KiCalendar date="2026-11-18" locale="en-US" />, [calendar], {
      scheme: 'light',
    });
    const theme = selectNativeTheme({ scheme: 'light' }).tokens;
    const today = () => screen.getByRole('button', { name: 'November 19, 2026, Today' });
    const selected = screen.getByRole('button', { name: 'November 18, 2026' });
    expect(state(today()).selected).toBe(false);
    expect(state(selected).selected).toBe(true);
    expect(styles(today()).backgroundColor).not.toBe(styles(selected).backgroundColor);
    expect(styles(today()).borderColor).toBe(theme['ki-outline-primary-high-em']);
    await fireEvent.press(today());
    expect(state(today()).selected).toBe(true);
    expect(styles(today()).borderColor).toBe(theme['ki-text-primary-on-primary']);
  } finally {
    jest.useRealTimers();
  }
});
