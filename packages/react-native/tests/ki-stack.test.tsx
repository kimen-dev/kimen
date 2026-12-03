// @native:ki-stack
// @spec:074-ki-stack-grid
import { expect, it, jest } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { I18nManager, Pressable, Text } from 'react-native';
import { KiStack } from '@kimen/react-native/ki-stack';
import { first, hosts, renderThemed, styles, themed } from './support.js';

const children = [
  <Pressable key="edit" accessibilityRole="button" style={{ flexGrow: 1 }}>
    <Text>Edit</Text>
  </Pressable>,
  <Pressable key="save" accessibilityRole="button">
    <Text>Save</Text>
  </Pressable>,
];

it('S1 S2 S5 S6 keeps controls in authored order in a wrapping RTL row', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  const view = await renderThemed(<KiStack>{children}</KiStack>);
  expect(styles(first(hosts('View')))).toMatchObject({ flexDirection: 'column' });
  await view.rerender(
    themed(
      <KiStack direction="row" wrap justify="between">
        {children}
      </KiStack>,
    ),
  );
  expect(styles(first(hosts('View')))).toMatchObject({
    direction: 'rtl',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  });
  const [edit, save] = screen.getAllByRole('button');
  expect(edit).toHaveAccessibleName('Edit');
  expect(save).toHaveAccessibleName('Save');
  expect(styles(screen.getByRole('button', { name: 'Edit' }))).toMatchObject({ flexGrow: 1 });
});

it('S7 S9 reads the selected gap from the theme and keeps unsupported lengths at the default', async () => {
  const view = await renderThemed(<KiStack gap="sm">{children}</KiStack>, {
    tokens: { 'ki-layout-spacing-sm': 31 },
  });
  expect(styles(first(hosts('View')))).toMatchObject({ gap: 31 });
  await view.rerender(themed(<KiStack gap={'7px' as 'sm'}>{children}</KiStack>));
  expect(styles(first(hosts('View')))).toMatchObject({ gap: 8 });
});
