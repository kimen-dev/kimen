// @spec:279-react-native-display-content
import { expect, it, jest } from '@jest/globals';
import { screen, userEvent } from '@testing-library/react-native';
import { Pressable, Text, View } from 'react-native';

import { KiQr } from '@kimen/react-native/ki-qr';
import { tokens } from '@kimen/react-native/theme/onmars/ki-qr';
import { renderThemed } from './support.js';

it('S8 keeps a host share action available alongside the named code', async () => {
  const share = jest.fn();
  await renderThemed(
    <View>
      <KiQr label="Pair your device" value="pairing-code" />
      <Pressable accessibilityRole="button" onPress={share}>
        <Text>Share pairing code</Text>
      </Pressable>
    </View>,
    { groups: [tokens] },
  );
  expect(screen.getByLabelText('Pair your device')).toBeOnTheScreen();
  await userEvent.setup().press(screen.getByRole('button', { name: 'Share pairing code' }));
  expect(share).toHaveBeenCalledTimes(1);
});
