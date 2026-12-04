// @native:ki-calendar
// @spec:234-ki-calendar
import { expect, it, jest } from '@jest/globals';
import { KiCalendar } from '@kimen/react-native/ki-calendar';
import { tokens as calendar } from '@kimen/react-native/theme/onmars/ki-calendar';
import { fireEvent, screen } from '@testing-library/react-native';
import { formContrast } from '../src/form-contrast.js';
import { renderData } from './data-support.js';
import { styles } from './support.js';

it('S5 separates the focus ring when the theme uses the selected fill as its focus color', async () => {
  const fill = '#333333';
  const surface = '#eeeeee';
  await renderData(<KiCalendar date="2026-11-18" locale="en-US" />, [calendar], {
    scheme: 'light',
    tokens: {
      'ki-calendar-bg': surface,
      'ki-surface-primary-med-em': fill,
      'ki-focus-ring-color': fill,
      'ki-outline-control': fill,
      'ki-state-layer-pressed': fill,
    },
  });
  const day = screen.getByRole('button', { name: /^November 18, 2026/u });
  await fireEvent(day, 'focus');
  const ratios = () => {
    const indicator = styles(day);
    const inner = day.queryAll((node) => {
      const style = styles(node);
      return (
        node.props.pointerEvents === 'none' &&
        style.position === 'absolute' &&
        Number(style.borderWidth) > 0
      );
    })[0];
    const innerInk = inner
      ? styles(inner).borderColor
      : (indicator.borderColor ?? indicator.outlineColor);
    return [
      formContrast(String(innerInk), fill, surface),
      formContrast(String(indicator.outlineColor), surface, surface),
    ];
  };
  expect(Math.min(...ratios())).toBeGreaterThanOrEqual(3);
  await fireEvent(day, 'responderGrant', {
    nativeEvent: { pageX: 0, pageY: 0 },
    persist: jest.fn(),
  });
  expect(Math.min(...ratios())).toBeGreaterThanOrEqual(3);
});
