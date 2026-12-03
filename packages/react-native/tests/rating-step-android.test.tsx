// @native:ki-rating
// @spec:120-ki-rating

import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { KiRating } from '@kimen/react-native/ki-rating';
import { tokens } from '@kimen/react-native/theme/onmars/ki-rating';
import { renderThemed } from './support.js';

it('S9 exposes integer Android step units while preserving fractional rating text and callback', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const change = jest.fn();
  await renderThemed(<KiRating label="Quality" precision={0.5} value={2.5} onKiChange={change} />, {
    groups: [tokens],
  });
  const control = screen.getByRole('adjustable');
  expect(control.props.accessibilityValue).toEqual({ min: 0, max: 10, now: 5, text: '2.5 of 5' });
  await fireEvent(control, 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } });
  expect(change.mock.calls).toEqual([[{ value: 2 }]]);
});
