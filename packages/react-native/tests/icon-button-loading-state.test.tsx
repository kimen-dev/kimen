// @native:ki-icon-button
// @spec:022-ki-icon-button
// @spec:046-button-loading
import { expect, it, jest } from '@jest/globals';
import { KiIconButton } from '@kimen/react-native/ki-icon-button';
import { screen } from '@testing-library/react-native';
import { AccessibilityInfo, Platform } from 'react-native';
import { renderThemed, state, themed } from './support.js';

it('S20 S12 clears expanded state on the same Android host without repeating its loading announcement', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const spoken = jest
    .spyOn(AccessibilityInfo, 'announceForAccessibility')
    .mockImplementation(() => undefined);
  const label = 'Refresh';
  const loadingLabel = 'Refreshing the feed';
  const button = () => screen.getByRole('button', { name: label });
  const view = await renderThemed(
    <KiIconButton label={label} loadingLabel={loadingLabel} expanded={false} />,
  );
  await view.rerender(
    themed(<KiIconButton label={label} loadingLabel={loadingLabel} expanded={false} loading />),
  );
  const original = button();
  expect(state(original)).toMatchObject({ expanded: false, disabled: false, busy: true });
  expect(spoken.mock.calls).toEqual([[loadingLabel]]);

  await view.rerender(themed(<KiIconButton label={label} loadingLabel={loadingLabel} loading />));
  expect(button() === original).toBe(true);
  expect(state(button())).toEqual({ disabled: false, busy: true });
  expect(spoken.mock.calls).toEqual([[loadingLabel]]);

  await view.rerender(themed(<KiIconButton label={label} loadingLabel={loadingLabel} />));
  await view.rerender(themed(<KiIconButton label={label} loadingLabel={loadingLabel} loading />));
  expect(spoken.mock.calls).toEqual([[loadingLabel], [loadingLabel]]);
});
