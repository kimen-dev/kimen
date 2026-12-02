import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { Platform } from 'react-native';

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
