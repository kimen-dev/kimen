// @native:ki-grid
// @spec:074-ki-stack-grid
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { I18nManager, Pressable, Text } from 'react-native';
import { KiGrid } from '@kimen/react-native/ki-grid';
import { first, hosts, renderThemed, styles, themed } from './support.js';

const controls = [
  <Pressable key="edit" data-span={2} accessibilityRole="button">
    <Text>Edit</Text>
  </Pressable>,
  <Pressable key="save" accessibilityRole="button">
    <Text>Save</Text>
  </Pressable>,
];

async function layout(width: number) {
  await fireEvent(first(hosts('View')), 'layout', { nativeEvent: { layout: { width } } });
}

it('S3 S5 S6 narrows to one fixed track and preserves controls in RTL reading order', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  await renderThemed(<KiGrid columns={3}>{controls}</KiGrid>);
  await layout(600);
  expect(styles(first(hosts('View').slice(1)))).toMatchObject({ width: 396 });
  await layout(300);
  expect(styles(first(hosts('View').slice(1)))).toMatchObject({ width: 300 });
  expect(styles(first(hosts('View')))).toMatchObject({ direction: 'rtl', flexWrap: 'wrap' });
  const [edit, save] = screen.getAllByRole('button');
  expect(edit).toHaveAccessibleName('Edit');
  expect(save).toHaveAccessibleName('Save');
});

it('S4 S7 S9 measures automatic tracks with the selected gap and defaults unsupported gaps', async () => {
  const options = { tokens: { 'ki-layout-spacing-sm': 20 } } as const;
  const view = await renderThemed(
    <KiGrid gap="sm" minColumn="8rem">
      {controls}
    </KiGrid>,
    options,
  );
  await layout(460);
  expect(styles(first(hosts('View')))).toMatchObject({ gap: 20 });
  expect(styles(first(hosts('View').slice(1)))).toMatchObject({ width: 300 });
  expect(styles(first(hosts('View').slice(3)))).toMatchObject({ width: 140 });
  await view.rerender(themed(<KiGrid gap={'7px' as 'sm'}>{controls}</KiGrid>));
  expect(styles(first(hosts('View')))).toMatchObject({ gap: 12 });
});
