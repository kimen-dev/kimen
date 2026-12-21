// @spec:189-ki-description-list
// @native:ki-description
// @native:ki-description-list
import { expect, it, jest } from '@jest/globals';
import { screen, userEvent } from '@testing-library/react-native';
import { Platform, Pressable, Text } from 'react-native';

import { KiDescription } from '@kimen/react-native/ki-description';
import { KiDescriptionList } from '@kimen/react-native/ki-description-list';
import { tokens as description } from '@kimen/react-native/theme/onmars/ki-description';
import { tokens as list } from '@kimen/react-native/theme/onmars/ki-description-list';

import { first, hosts, renderThemed, styles, themed, paintContrast } from './support.js';

const theme = { groups: [description, list] };

it('S1 S3 reads paired native terms in authored order without hardware focus', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  await renderThemed(
    <KiDescriptionList label="Deployment">
      <KiDescription name="Service">Billing API</KiDescription>
      <KiDescription name="Retries">{0}</KiDescription>
    </KiDescriptionList>,
    theme,
  );
  expect(screen.getByLabelText('Deployment')).toBeOnTheScreen();
  const pairs = hosts('View').filter(({ props }) => props.accessibilityRole === 'text');
  expect(pairs.map(({ props }) => props.accessibilityLabel)).toEqual([
    'Service: Billing API',
    'Retries: 0',
  ]);
  expect(pairs.every(({ props }) => !props.accessible && props.focusable === false)).toBe(true);
});

it('S2 keeps an authored action in a value as its own activation target', async () => {
  const copy = jest.fn();
  await renderThemed(
    <KiDescriptionList label="Deployment">
      <KiDescription name="Commit">
        <Pressable accessibilityRole="button" onPress={copy}>
          <Text>Copy SHA</Text>
        </Pressable>
      </KiDescription>
    </KiDescriptionList>,
    theme,
  );
  expect(screen.getByText('Commit')).toBeOnTheScreen();
  await userEvent.setup().press(screen.getByRole('button', { name: 'Copy SHA' }));
  expect(copy).toHaveBeenCalledTimes(1);
});

it('S4 S5 repaints the term and stacks values in compact column layout', async () => {
  const descriptionList = (layout: 'rows' | 'columns') => (
    <KiDescriptionList label="Invoice" layout={layout} density="compact">
      <KiDescription name="Zone">Local</KiDescription>
    </KiDescriptionList>
  );
  const view = await renderThemed(descriptionList('rows'), theme);
  const term = () => screen.getByText('Zone', { includeHiddenElements: true });
  const row = () =>
    first(hosts('View').filter(({ props }) => props.accessibilityLabel === 'Zone: Local'));
  const original = styles(term()).color;
  await view.rerender(
    themed(descriptionList('columns'), {
      ...theme,
      tokens: { 'ki-description-list-term-fg': '#234567' },
    }),
  );
  expect(styles(term()).color).not.toBe(original);
  expect(styles(row()).flexDirection).toBe('column');
});

it('S1 S3 groups a term and value with a passive responder callback', async () => {
  await renderThemed(
    <KiDescriptionList label="Settings">
      <KiDescription name="Region">
        <Text onResponderTerminationRequest={() => false}>North</Text>
      </KiDescription>
    </KiDescriptionList>,
    theme,
  );
  expect(screen.getByLabelText('Region: North')).toBeOnTheScreen();
});

it('S3 keeps actionable drag Text out of passive term and value grouping', async () => {
  const claim = jest.fn(() => true);
  await renderThemed(
    <KiDescriptionList label="Settings">
      <KiDescription name="Region">
        <Text onStartShouldSetResponder={claim} onResponderMove={jest.fn()}>
          North
        </Text>
      </KiDescription>
    </KiDescriptionList>,
    theme,
  );
  expect(screen.queryByLabelText('Region: North')).toBeNull();
  expect(screen.getByText('North')).toBeOnTheScreen();
  expect(claim).not.toHaveBeenCalled();
});

it('S1 S2 S4 uses list typography, the row hairline and a wrapping rich value', async () => {
  await renderThemed(
    <KiDescriptionList label="Deployment">
      <KiDescription name="Service">Billing API</KiDescription>
      <KiDescription name="Commit" testID="commit">
        <Text>9f3c2e1</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Copy SHA" />
      </KiDescription>
    </KiDescriptionList>,
    { groups: [description, list] },
  );
  expect(styles(screen.getByText('Service', { includeHiddenElements: true })).fontWeight).toBe(600);
  expect(styles(screen.getByText('Billing API', { includeHiddenElements: true })).fontWeight).toBe(
    600,
  );
  const row = styles(screen.getByTestId('commit'));
  expect(row.borderTopWidth).toBe(1);
  expect(paintContrast(row.borderTopColor ?? row.borderColor, '#ffffff')).toBeLessThan(3);
  const value = screen.getByRole('button', { name: 'Copy SHA' }).parent;
  if (!value) throw new Error('Expected the value row');
  expect(styles(value)).toMatchObject({ flexDirection: 'row', flexWrap: 'wrap', gap: 4 });
});
