// @native:ki-button
// @spec:002-ki-button
import { expect, it } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { KiButton } from '@kimen/react-native/ki-button';
import { renderThemed, state, themed } from './support.js';

it('S40 exposes the application disclosure state and removes it when unset', async () => {
  const view = await renderThemed(<KiButton expanded="false">Details</KiButton>);
  const disclosure = () => screen.getByRole('button', { name: 'Details' });
  expect(state(disclosure()).expanded).toBe(false);

  await view.rerender(themed(<KiButton expanded="true">Details</KiButton>));
  expect(state(disclosure()).expanded).toBe(true);

  await view.rerender(themed(<KiButton>Details</KiButton>));
  expect(state(disclosure()).expanded).toBeUndefined();
});
