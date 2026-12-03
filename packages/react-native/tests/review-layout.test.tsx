import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { Dimensions, Text, View } from 'react-native';
import { KiPageHeader } from '@kimen/react-native/ki-page-header';
import { KiStep } from '@kimen/react-native/ki-step';
import { KiStepper } from '@kimen/react-native/ki-stepper';
import { renderNavigation } from './navigation-support.js';
import { navigationGroups } from './review-support.js';
import { first, hosts, styles } from './support.js';

async function measure(width: number) {
  await fireEvent(first(hosts('View')), 'layout', { nativeEvent: { layout: { width } } });
}

it('R8 the title keeps its own line when wide actions need the available space', async () => {
  await renderNavigation(
    <KiPageHeader
      heading="Workspace"
      actions={
        <View style={{ width: 424 }}>
          <Text>Actions</Text>
        </View>
      }
    />,
    navigationGroups,
    { tokens: { 'ki-layout-grid-fixed-breakpoint': 900 } },
  );
  await measure(450);
  const title = screen.getByRole('header', { name: 'Workspace' });
  const titleRegion = first(hosts('View').filter((node) => node === title.parent));
  const row = first(hosts('View').filter((node) => node === titleRegion.parent));
  expect(styles(row)).toMatchObject({ flexDirection: 'row', flexWrap: 'wrap' });
  expect(styles(titleRegion).minWidth).toBeGreaterThan(24);
});

it('R8 many measured steps have a content-aware width and a breakpoint independent of grid', async () => {
  const size = Dimensions.get('window');
  jest.spyOn(Dimensions, 'get').mockReturnValue({ ...size, fontScale: 1 });
  await renderNavigation(
    <KiStepper label="Setup">
      {Array.from({ length: 12 }, (_, index) => (
        <KiStep key={index}>{`Setup step ${String(index + 1)}`}</KiStep>
      ))}
    </KiStepper>,
    navigationGroups,
    { tokens: { 'ki-layout-grid-fixed-breakpoint': 900 } },
  );
  await measure(360);
  const list = first(hosts('View').filter(({ props }) => props.role === 'list'));
  expect(styles(list)).toMatchObject({ flexDirection: 'row', flexWrap: 'wrap' });
  const rows = hosts('View').filter((node) => node.parent === list);
  expect(rows).toHaveLength(12);
  for (const row of rows) expect(styles(row).minWidth).toBeGreaterThan(44);
});
