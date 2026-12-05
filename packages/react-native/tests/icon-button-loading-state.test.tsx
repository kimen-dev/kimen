// @native:ki-icon-button
// @spec:022-ki-icon-button
// @spec:046-button-loading
import { expect, it, jest } from '@jest/globals';
import { KiIconButton } from '@kimen/react-native/ki-icon-button';
import { screen } from '@testing-library/react-native';
import { AccessibilityInfo, Platform } from 'react-native';
import { androidDisclosureNode } from './android-disclosure-node.js';
import { renderThemed, state, themed } from './support.js';

it('[022 S20] [046 S12] clears a disclosure action on the same Android host without repeating its loading announcement', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const spoken = jest
    .spyOn(AccessibilityInfo, 'announceForAccessibility')
    .mockImplementation(() => undefined);
  const label = 'Refresh';
  const loadingLabel = 'Refreshing the feed';
  const button = () => screen.getByRole('button', { name: label });
  const activate = jest.fn();
  const view = await renderThemed(
    <KiIconButton label={label} loadingLabel={loadingLabel} expanded={false} onClick={activate} />,
  );
  const node = androidDisclosureNode();
  expect(node.actions(button().props)).toEqual(['kimen-expand']);
  await view.rerender(
    themed(
      <KiIconButton
        label={label}
        loadingLabel={loadingLabel}
        expanded={false}
        onClick={activate}
        loading
      />,
    ),
  );
  const original = button();
  expect(state(original)).toMatchObject({ disabled: false, busy: true });
  expect(spoken.mock.calls).toEqual([[loadingLabel]]);

  await view.rerender(themed(<KiIconButton label={label} loadingLabel={loadingLabel} loading />));
  expect(button() === original).toBe(true);
  expect(node.actions(button().props)).toEqual([]);
  expect(state(button())).toEqual({ disabled: false, busy: true });
  expect(spoken.mock.calls).toEqual([[loadingLabel]]);

  await view.rerender(themed(<KiIconButton label={label} loadingLabel={loadingLabel} />));
  await view.rerender(themed(<KiIconButton label={label} loadingLabel={loadingLabel} loading />));
  expect(spoken.mock.calls).toEqual([[loadingLabel], [loadingLabel]]);
});
