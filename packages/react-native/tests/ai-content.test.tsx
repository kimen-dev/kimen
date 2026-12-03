import { expect, it } from '@jest/globals';
import { Text } from 'react-native';

import { contentItems, plainText } from '../src/ai-content.js';

it('keeps authored order and exact text through fragments', () => {
  const children = (
    <>
      first <>{'  second\n'}</>
      <Text>decorative</Text>
      {17}
    </>
  );
  expect(contentItems(children)).toHaveLength(4);
  expect(plainText(children)).toBe('first   second\n17');
});
