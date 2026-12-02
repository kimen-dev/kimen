// @spec:279-react-native-display-content
import { expect, it, jest } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { Dimensions } from 'react-native';

import { tokens } from '@kimen/react-native/theme/onmars/ki-note';

import { KiNote } from '@kimen/react-native/ki-note';
import { renderThemed } from './support.js';

it('S7 leaves the complete message available to native font scaling', async () => {
  jest
    .spyOn(Dimensions, 'get')
    .mockReturnValue({ width: 320, height: 640, scale: 2, fontScale: 2 });
  await renderThemed(<KiNote tone="warning">Changes take effect tomorrow</KiNote>, {
    groups: [tokens],
  });
  const message = screen.getByText('Changes take effect tomorrow');
  expect(message.props.allowFontScaling).not.toBe(false);
  expect(message.props.numberOfLines).toBeUndefined();
  expect(screen.queryByRole('image')).toBeNull();
});
