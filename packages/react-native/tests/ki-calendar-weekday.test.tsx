// @native:ki-calendar
// @spec:234-ki-calendar
import { expect, it } from '@jest/globals';
import { KiCalendar } from '@kimen/react-native/ki-calendar';
import { tokens as calendar } from '@kimen/react-native/theme/onmars/ki-calendar';
import { dataView, renderData } from './data-support.js';
import { first, hosts } from './support.js';

it('S2 orders weekdays with regional defaults and overrides without Intl.Locale', async () => {
  const descriptor = Object.getOwnPropertyDescriptor(Intl, 'Locale');
  Reflect.deleteProperty(Intl, 'Locale');
  try {
    const headers = () => hosts('Text').filter(({ props }) => props.role === 'columnheader');
    const view = await renderData(<KiCalendar date="2026-11-18" view="week" locale="es-ES" />, [
      calendar,
    ]);
    expect(first(headers()).props.accessibilityLabel).toBe('lunes');
    await view.rerender(
      dataView(<KiCalendar date="2026-11-18" view="week" locale="en-US" />, [calendar]),
    );
    expect(first(headers()).props.accessibilityLabel).toBe('Sunday');
    await view.rerender(
      dataView(<KiCalendar date="2026-11-18" view="week" locale="en" />, [calendar]),
    );
    expect(first(headers()).props.accessibilityLabel).toBe('Monday');
    await view.rerender(
      dataView(<KiCalendar date="2026-11-18" view="week" locale="en-US" firstDayOfWeek={6} />, [
        calendar,
      ]),
    );
    expect(first(headers()).props.accessibilityLabel).toBe('Saturday');
  } finally {
    if (descriptor) Object.defineProperty(Intl, 'Locale', descriptor);
  }
});
