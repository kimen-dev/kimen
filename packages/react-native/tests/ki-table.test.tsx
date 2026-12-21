// @native:ki-table
// @spec:097-ki-table
import { KiTable, KiTableContent } from '@kimen/react-native/ki-table';
import type { KiTableColumn, KiTableProps, KiTableRow } from '@kimen/react-native/ki-table';
import { tokens as table } from '@kimen/react-native/theme/onmars/ki-table';
import { fireEvent, screen } from '@testing-library/react-native';
import { expect, it, jest } from '@jest/globals';
import { Dimensions, I18nManager, Platform, Pressable, Text, View } from 'react-native';
import type { ViewProps } from 'react-native';
import { first, hosts, state, styles, paintContrast } from './support.js';
import { themeGroups, themeProfiles, themeSelector } from './theme-support.js';
import { dataView, renderData } from './data-support.js';
import { backgroundImage, gradient } from './surface-gradient.fixture.js';

const columns: KiTableColumn[] = [
  { label: 'Name', rowHeader: true, sortKey: 'name', sortDirection: 'ascending' },
  { label: 'Requests', numeric: true, sortKey: 'requests' },
];
const billing = { dataKey: 'billing', cells: ['Billing API', 12] };
const search = { dataKey: 'search', cells: ['Search index', 31] };
const rows = [billing, search];

function services(props: KiTableProps = {}, records: KiTableRow[] = rows) {
  return (
    <KiTable {...props}>
      <KiTableContent caption="Services" columns={columns} rows={records} />
    </KiTable>
  );
}

it('S2 S9 S12 announces headers and requests a sort without taking ownership', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const onKiSort = jest.fn();
  await renderData(services({ onKiSort }), [table]);
  const name = screen.getByRole('columnheader', { name: 'Name' });
  expect(name).toHaveAccessibilityValue({ text: 'Ascending' });
  expect(screen.getByLabelText('Services')).toBeOnTheScreen();
  expect(screen.getByRole('rowheader', { name: 'Billing API' })).toBeOnTheScreen();
  await fireEvent.press(name);
  await fireEvent.press(screen.getByRole('columnheader', { name: 'Requests' }));
  expect(onKiSort.mock.calls).toEqual([
    [{ key: 'name', direction: 'descending' }],
    [{ key: 'requests', direction: 'ascending' }],
  ]);
  expect(name).toHaveAccessibilityValue({ text: 'Ascending' });
  expect(screen.getAllByRole('rowheader').map((header) => header.props.children)).toEqual([
    'Billing API',
    'Search index',
  ]);
});

it('S3 S4 S10 reports keyed selection in displayed order and exposes mixed state', async () => {
  const onKiSelectionChange = jest.fn();
  await renderData(services({ selectable: true, onKiSelectionChange }), [table]);
  const control = screen.getByRole('checkbox', { name: 'Select Search index' });
  await fireEvent(control, 'focus');
  expect(onKiSelectionChange).not.toHaveBeenCalled();
  await fireEvent.press(control);
  const bulk = screen.getByRole('checkbox', { name: 'Select all rows' });
  expect(bulk).toBePartiallyChecked();
  await fireEvent.press(bulk);
  await fireEvent.press(bulk);
  expect(onKiSelectionChange.mock.calls).toEqual([
    [{ keys: ['search'] }],
    [{ keys: ['billing', 'search'] }],
    [{ keys: [] }],
  ]);
});

it('S5 S8 S19 reconciles selection and mode on the same mounted table without emitting', async () => {
  const onKiSelectionChange = jest.fn();
  const options = { selectable: true, onKiSelectionChange };
  const rendered = await renderData(services(options), [table]);
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Select all rows' }));
  const current = [search, { dataKey: 'web', cells: ['Web app', 3] }];
  await rendered.rerender(dataView(services(options, current), [table]));
  expect(screen.getByRole('checkbox', { name: 'Select Search index' })).toBeChecked();
  expect(screen.getByRole('checkbox', { name: 'Select Web app' })).not.toBeChecked();
  expect(screen.getByRole('checkbox', { name: 'Select all rows' })).toBePartiallyChecked();
  await rendered.rerender(dataView(services({ ...options, selectable: false }, current), [table]));
  expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
  await rendered.rerender(dataView(services(options, current), [table]));
  expect(screen.getByRole('checkbox', { name: 'Select Search index' })).not.toBeChecked();
  expect(onKiSelectionChange).toHaveBeenCalledTimes(1);
});

it('S13 uses localized selection labels and leaves duplicate and blank keys unselectable', async () => {
  await renderData(
    services(
      {
        selectable: true,
        selectAllLabel: 'Tous les services',
        rowSelectionLabel: 'Sélectionner {row}',
      },
      [...rows, { ...billing }, { dataKey: ' ', cells: ['Other'] }],
    ),
    [table],
  );
  expect(screen.getAllByRole('checkbox')).toHaveLength(3);
  expect(screen.getByRole('checkbox', { name: 'Tous les services' })).toBeOnTheScreen();
  expect(screen.getByRole('checkbox', { name: 'Sélectionner Billing API' })).toBeOnTheScreen();
});

it('S1 S7 S11 keeps its content in a horizontal frame with a native sticky header', async () => {
  await renderData(services({ stickyHeader: true }), [table]);
  const frame = first(hosts('RCTScrollView').filter(({ props }) => props.horizontal));
  expect(frame.props.horizontal).toBe(true);
  expect(frame.props.onKeyDown).toBeUndefined();
  expect(
    hosts('RCTScrollView').some(
      ({ props }) => Array.isArray(props.stickyHeaderIndices) && props.stickyHeaderIndices[0] === 0,
    ),
  ).toBe(true);
  expect(screen.getByText('Requests')).toBeOnTheScreen();
});

it('S6 S17 keeps existing rows while exposing busy state and a static hidden placeholder', async () => {
  await renderData(services({ loading: true }), [table]);
  expect(state(screen.getByLabelText('Services')).busy).toBe(true);
  expect(screen.getByText('Billing API')).toBeOnTheScreen();
  expect(
    hosts('View').some(
      ({ props }) =>
        props.accessibilityElementsHidden &&
        props.importantForAccessibility === 'no-hide-descendants',
    ),
  ).toBe(true);
  expect(
    hosts('View').some(
      (node) =>
        styles(node).backgroundColor === table.select({ scheme: 'light' })['ki-table-skeleton'],
    ),
  ).toBe(true);
});

it('S14 S15 S20 grows rows from compact density and repaints header and secondary surfaces', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  await renderData(services({ density: 'compact', stickyHeader: true }), [table], {
    scheme: 'light',
    tokens: { 'ki-table-meta-bg': '#556633', 'ki-table-header-bg': '#eff0f0' },
  });
  const numeric = screen.getByText('12');
  expect(styles(numeric).fontVariant).toEqual(['tabular-nums']);
  const cell = first(hosts('View').filter((node) => styles(node).backgroundColor === '#556633'));
  expect(styles(cell)).toMatchObject({ minHeight: 40, alignItems: 'flex-end' });
  expect(styles(cell).height).toBeUndefined();
  expect(hosts('View').some((node) => styles(node).backgroundColor === '#eff0f0')).toBe(true);
});

it('S16 S18 paints separate focus and selection indicators on 44 dp activation surfaces', async () => {
  await renderData(
    services({ density: 'compact', selectable: true }, [{ ...billing, selected: true }]),
    [table],
  );
  const column = screen.getByRole('columnheader', { name: 'Name' });
  const checkbox = screen.getByRole('checkbox', { name: 'Select Billing API' });
  expect(styles(column).minHeight).toBeGreaterThanOrEqual(44);
  expect(styles(column).minWidth).toBeGreaterThanOrEqual(44);
  expect(styles(checkbox).minHeight).toBeGreaterThanOrEqual(44);
  expect(styles(checkbox).minWidth).toBeGreaterThanOrEqual(44);
  await fireEvent(column, 'focus');
  expect(hosts('View').some((node) => styles(node).borderColor === '#ffffff')).toBe(true);
  expect(checkbox).toBeChecked();
});

type HeaderRoleProps = Pick<ViewProps, 'role' | 'accessibilityRole'>;

function isAndroidHeading({ role, accessibilityRole }: HeaderRoleProps): boolean {
  // ReactAccessibilityDelegate maps role to the native role before setting isHeading.
  return role == null ? accessibilityRole === 'header' : role === 'heading';
}

it('S12 exposes native Android headings and keeps sort activation and its spoken value', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const onKiSort = jest.fn();
  await renderData(
    <KiTable onKiSort={onKiSort}>
      <KiTableContent columns={[...columns, { label: 'Status' }]} rows={rows} />
    </KiTable>,
    [table],
  );
  const header = screen.getByLabelText('Name');
  expect({
    sortableColumn: isAndroidHeading(header.props as HeaderRoleProps),
    passiveColumn: isAndroidHeading(screen.getByText('Status').props as HeaderRoleProps),
    rowHeader: isAndroidHeading(screen.getByText('Billing API').props as HeaderRoleProps),
    plainCell: isAndroidHeading(screen.getByText('12').props as HeaderRoleProps),
  }).toEqual({ sortableColumn: true, passiveColumn: true, rowHeader: true, plainCell: false });
  // BaseViewManager builds the content description from these properties.
  const value = header.props.accessibilityValue as { text?: string } | undefined;
  const contentDescription = [header.props.accessibilityLabel as string | undefined, value?.text]
    .filter(Boolean)
    .join(', ');
  expect(contentDescription).toBe('Name, Ascending');
  await fireEvent(header, 'click', { currentTarget: header, target: header, nativeEvent: {} });
  expect(onKiSort.mock.calls).toEqual([[{ key: 'name', direction: 'descending' }]]);
});

it('S7 removes the native pin when stickyHeader changes on the mounted table', async () => {
  const view = await renderData(services({ stickyHeader: true }), [table]);
  const pinned = () =>
    first(hosts('RCTScrollView').filter(({ props }) => !props.horizontal)).props
      .stickyHeaderIndices as readonly number[] | undefined;
  expect(pinned()).toEqual([0]);
  await view.rerender(dataView(services({ stickyHeader: false }), [table]));
  expect(pinned() ?? []).toEqual([]);
});

it('S12 names each value with column and row context and leaves cell controls operable', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const open = jest.fn();
  await renderData(
    <KiTable>
      <KiTableContent
        caption="Services"
        columns={[...columns, { label: 'Actions' }]}
        rows={[
          {
            ...billing,
            cells: [
              ...billing.cells,
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Inspect"
                onPress={open}
                key="inspect"
              />,
            ],
          },
        ]}
      />
    </KiTable>,
    [table],
  );
  expect(screen.getByLabelText('Billing API, Requests, 12')).toBeOnTheScreen();
  expect(screen.getByRole('heading', { name: 'Billing API' })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Inspect' }));
  expect(open).toHaveBeenCalledTimes(1);
});

it('S12 supplies context for text beside a control in the same authored cell', async () => {
  const inspect = jest.fn();
  await renderData(
    <KiTable>
      <KiTableContent
        columns={[{ label: 'Service', rowHeader: true }, { label: 'Status' }]}
        rows={[
          {
            cells: [
              'Billing API',
              <View key="details">
                <Text>Degraded</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Inspect"
                  onPress={inspect}
                />
              </View>,
            ],
          },
        ]}
      />
    </KiTable>,
    [table],
  );
  expect(screen.getByLabelText('Billing API, Status, Degraded')).toBeOnTheScreen();
  const control = screen.getByRole('button', { name: 'Inspect' });
  expect(control).toBeEnabled();
  await fireEvent.press(control);
  expect(inspect).toHaveBeenCalledTimes(1);
});

it('S15 layers the frame and sticky header gradients over their independent fills', async () => {
  await renderData(services({ stickyHeader: true }), [table], {
    tokens: {
      'ki-table-bg': '#223344',
      'ki-table-bg-image': gradient,
      'ki-table-header-bg': '#334455',
      'ki-table-header-bg-image': gradient,
    },
  });
  expect(screen.getByLabelText('Services')).toHaveStyle({
    backgroundColor: '#223344',
    experimental_backgroundImage: backgroundImage,
  });
  const header = first(hosts('View').filter((node) => styles(node).backgroundColor === '#334455'));
  expect(header).toHaveStyle({ experimental_backgroundImage: backgroundImage });
});

it('S15 exposes the frame gradient through ordinary body rows and keeps the selected fill', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const selectedFill = '#553366';
  await renderData(
    services({ selectable: true, stickyHeader: true }, [billing, { ...search, selected: true }]),
    [table],
    {
      tokens: {
        'ki-table-bg': '#223344',
        'ki-table-bg-image': gradient,
        'ki-table-row-selected-bg': selectedFill,
      },
    },
  );

  const frame = screen.getByLabelText('Services');
  expect(frame).toHaveStyle({ experimental_backgroundImage: backgroundImage });
  function fillsBetweenCellAndFrame(name: string) {
    const fills = [];
    let layer = screen.getByRole('rowheader', { name }).parent;
    while (layer && layer !== frame) {
      const { backgroundColor } = styles(layer);
      if (backgroundColor !== undefined) fills.push(backgroundColor);
      layer = layer.parent;
    }
    expect(layer).toBe(frame);
    return fills;
  }
  expect(fillsBetweenCellAndFrame('Billing API')).toEqual([]);
  expect(fillsBetweenCellAndFrame('Search index')).toEqual([selectedFill]);
});

it.each(themeProfiles)(
  'S10 S16 paints rounded-square checkbox marks and a table hairline in $name $scheme contrast=$increasedContrast',
  async ({ name, scheme, increasedContrast }) => {
    const select = themeSelector(name);
    await renderData(
      services({ selectable: true }, [billing, { ...search, selected: true }]),
      themeGroups(name, 'ki-table'),
      {
        theme: (input) => select({ ...input, increasedContrast }),
        scheme,
      },
    );
    const marks = screen
      .getAllByRole('checkbox')
      .map((action) =>
        first(
          action.queryAll(
            (node) =>
              node.props.accessibilityElementsHidden === true &&
              styles(node).width === styles(node).height &&
              Number(styles(node).width) > 0,
          ),
        ),
      );
    expect(marks.map((mark) => styles(mark).borderRadius)).toEqual(
      Array(3).fill(name === 'onmars' ? 6 : 4),
    );
    const frame = styles(screen.getByLabelText('Services'));
    expect(frame.borderWidth).toBe(1);
    const ratio = paintContrast(frame.borderColor, frame.backgroundColor);
    if (increasedContrast) expect(ratio).toBeGreaterThanOrEqual(3);
    else expect(ratio).toBeLessThan(3);
    const rowEdge = hosts('View').find((node) => styles(node).borderBottomWidth === 1);
    if (!rowEdge) throw new Error('Expected the row divider');
    expect(styles(rowEdge).borderBottomColor).toBe(frame.borderColor);
  },
);

it('S14 gives scaled text wider columns in the horizontal frame', async () => {
  const window = Dimensions.get('window');
  jest.spyOn(Dimensions, 'get').mockReturnValue({ ...window, width: 320, fontScale: 2 });
  await renderData(services(), [table]);
  const name = screen.getByRole('columnheader', { name: 'Name' });
  expect(styles(name).width).toBeGreaterThanOrEqual(192);
});
