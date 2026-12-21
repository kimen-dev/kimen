// @native:ki-markdown
// @spec:130-ki-markdown
import { KiMarkdown } from '@kimen/react-native/ki-markdown';
import { tokens as checkbox } from '@kimen/react-native/theme/onmars/ki-checkbox';
import { tokens as link } from '@kimen/react-native/theme/onmars/ki-link';
import { tokens as markdown } from '@kimen/react-native/theme/onmars/ki-markdown';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen, within } from '@testing-library/react-native';
import { Dimensions, Platform } from 'react-native';
import { first, hosts, renderThemed, styles, themed } from './support.js';

const groups = [markdown, checkbox, link];
const header = '| Name | Value |\n| --- | --- |';
const platforms = ['ios', 'android'] as const;

it.each(platforms)(
  'S8 exposes column headers with the native heading mapping on %s',
  async (os) => {
    jest.replaceProperty(Platform, 'OS', os);
    await renderThemed(<KiMarkdown srcText={`${header}\n| First | Second |`} />, { groups });
    // RN maps 'heading' to UIAccessibilityTraitHeader and Android's HEADER role.
    const heading = screen.getByRole('heading', { name: 'Name' });
    expect(hosts('Text')).toContain(heading);
    const table = first(hosts('View').filter(({ props }) => props.role === 'table'));
    const rows = table.queryAll(({ props }) => props.role === 'row');
    expect(rows).toHaveLength(2);
    expect(within(first(rows)).getByText('Name')).toBe(heading);
  },
);

it('S8 gives an image-only Android column heading its native content description', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  await renderThemed(
    <KiMarkdown
      allowImages
      srcText={'| ![Status](https://example.com/status.png) |\n| --- |\n| Ready |'}
    />,
    { groups },
  );
  const heading = screen.getByRole('heading', { name: 'Status' });
  expect(hosts('Text')).toContain(heading);
  expect(hosts('Image').map(({ props }) => props.accessibilityLabel)).toContain('Status');
  // Android maps the Text host's label to contentDescription. The inline image
  // contributes an attachment placeholder to the host text.
  expect(heading.props).toMatchObject({
    role: 'heading',
    screenReaderFocusable: true,
    accessibilityLabel: 'Status',
  });
});

it('S8 clears the native label when an Android column heading is emptied', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const options = { groups };
  const table = (headingRow: string) => (
    <KiMarkdown srcText={`${headingRow}\n| --- | --- |\n| Ready | First |`} />
  );
  const view = await renderThemed(table('| Status | Value |'), options);
  const heading = screen.getByRole('heading', { name: 'Status' });
  expect(heading.props.accessibilityLabel).toBe('Status');

  await view.rerender(themed(table('| | Value |'), options));

  expect(first(screen.getAllByRole('heading'))).toBe(heading);
  // Android leaves the old contentDescription in place when Fabric sends null.
  expect(heading.props.accessibilityLabel).toBe('');
});

it.each(platforms)('S8 names a readable cell with its column on %s', async (os) => {
  jest.replaceProperty(Platform, 'OS', os);
  await renderThemed(<KiMarkdown srcText={`${header}\n| First | Second |`} />, { groups });
  expect(screen.getByRole('cell', { name: 'Name: First' })).toBe(screen.getByText('First'));
  expect(screen.getByRole('cell', { name: 'Value: Second' })).toBe(screen.getByText('Second'));
});

it.each(platforms)('S8 includes column context in a cell link name on %s', async (os) => {
  jest.replaceProperty(Platform, 'OS', os);
  const onNavigate = jest.fn();
  await renderThemed(<KiMarkdown srcText={`${header}\n| [First](/guide) | Second |`} />, {
    groups,
    onNavigate,
  });
  const firstLink = screen.getByRole('link', { name: 'Name: First' });
  expect(firstLink.props.focusable).toBe(true);
  await fireEvent.press(firstLink);
  expect(onNavigate).toHaveBeenCalledTimes(1);
  expect(onNavigate).toHaveBeenCalledWith('/guide');
});

it.each([
  [1, 88],
  [2, 176],
])(
  'S8 fills a narrow table viewport and allows wide tables to scroll at font scale %s',
  async (fontScale, minimumColumnWidth) => {
    jest.spyOn(Dimensions, 'get').mockReturnValue({
      ...Dimensions.get('window'),
      width: 320,
      fontScale,
    });
    await renderThemed(<KiMarkdown srcText={`${header}\n| First | Second |`} />, { groups });
    const scroll = first(hosts('RCTScrollView'));
    expect(scroll).toHaveProp('horizontal', true);
    expect(scroll.props.scrollEnabled).not.toBe(false);
    expect(styles({ props: { style: scroll.props.contentContainerStyle } }).flexGrow).toBe(1);
    const table = first(scroll.queryAll((node) => node.props.role === 'table'));
    expect(styles(table)).toMatchObject({ flexGrow: 1, minWidth: 2 * minimumColumnWidth });
    for (const cell of [
      screen.getByRole('heading', { name: 'Name' }),
      screen.getByRole('heading', { name: 'Value' }),
      screen.getByRole('cell', { name: 'Name: First' }),
      screen.getByRole('cell', { name: 'Value: Second' }),
    ]) {
      const column = cell.parent;
      if (!column) throw new Error('Expected the column container');
      expect(styles(column)).toMatchObject({ flex: 1, minWidth: minimumColumnWidth });
      expect(styles(column).width).toBeUndefined();
    }
    expect(
      table.queryAll((node) => styles(node).borderBottomColor === 'rgba(24, 22, 19, 0.1)').length,
    ).toBeGreaterThan(0);
  },
);
