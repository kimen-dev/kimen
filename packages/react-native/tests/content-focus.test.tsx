// @spec:107-interactive-list
// @native:ki-list
// @native:ki-list-item
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { Platform, View } from 'react-native';

import { KiList } from '@kimen/react-native/ki-list';
import { KiListItem } from '@kimen/react-native/ki-list-item';
import { tokens as list } from '@kimen/react-native/theme/onmars/ki-list';
import { KiCard } from '@kimen/react-native/ki-card';
import { tokens } from '@kimen/react-native/theme/onmars/ki-card';
import { first, hosts, renderThemed, styles } from './support.js';

it('paints two border outlines on older Android and keeps them out of interaction', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  await renderThemed(<KiCard interactive header="Project" />, { groups: [tokens] });
  const action = screen.getByRole('button', { name: 'Project' });
  await fireEvent(action, 'focus');
  const rings = hosts('View').filter(
    (node) => node.props.pointerEvents === 'none' && styles(node).borderWidth !== undefined,
  );
  expect(rings).toHaveLength(2);
  expect(styles(first(rings)).borderColor).not.toBe(styles(first(rings.slice(1))).borderColor);
  expect(
    rings.every(({ props }) => props.importantForAccessibility === 'no-hide-descendants'),
  ).toBe(true);
  await fireEvent(action, 'blur');
  expect(
    hosts('View').filter(
      (node) => node.props.pointerEvents === 'none' && styles(node).borderWidth !== undefined,
    ),
  ).toHaveLength(0);
});

it('S14 paints genuine iOS View focus events and clears paint on blur', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const activated = jest.fn();
  await renderThemed(
    <View>
      <KiCard interactive header="Project" onKiActivate={activated} />
      <KiList label="Regions" selection="single">
        <KiListItem>North</KiListItem>
      </KiList>
    </View>,
    { groups: [tokens, list] },
  );
  const action = screen.getByRole('button', { name: 'Project' });
  const visibleOutlines = () =>
    hosts('View').filter(
      (node) =>
        node.props.pointerEvents === 'none' &&
        styles(node).position === 'absolute' &&
        styles(node).borderWidth !== undefined,
    );
  expect(action.props.focusable).toBe(true);
  expect(visibleOutlines()).toHaveLength(0);
  await fireEvent(action, 'focus');
  expect(visibleOutlines()).toHaveLength(2);
  await fireEvent(action, 'blur');
  expect(visibleOutlines()).toHaveLength(0);
  const choice = screen.getByRole('radio', { name: 'North' });
  expect(choice.props.focusable).toBe(true);
  await fireEvent(choice, 'focus');
  expect(visibleOutlines()).toHaveLength(2);
  await fireEvent(action, 'accessibilityTap');
  expect(activated).toHaveBeenCalledTimes(1);
});
