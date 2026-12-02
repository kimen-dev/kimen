// @spec:278-react-native-display-primitives
import { expect, it, jest } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { Dimensions } from 'react-native';
import { KiBadge } from '@kimen/react-native/ki-badge';
import { tokens } from '@kimen/react-native/theme/onmars/ki-badge';
import { first, hosts, renderThemed, styles } from './support.js';

it('S2 allows a badge label to grow and wrap with device text size', async () => {
  jest
    .spyOn(Dimensions, 'get')
    .mockReturnValue({ width: 320, height: 640, scale: 2, fontScale: 2 });
  await renderThemed(<KiBadge>Payment pending</KiBadge>, { groups: [tokens] });
  const label = screen.getByText('Payment pending');
  expect(label.props.allowFontScaling).toBe(true);
  expect(label.props.numberOfLines).toBeUndefined();
  const pill = first(hosts('View').filter((node) => typeof styles(node).minHeight === 'number'));
  expect(styles(pill).height).toBeUndefined();
});
