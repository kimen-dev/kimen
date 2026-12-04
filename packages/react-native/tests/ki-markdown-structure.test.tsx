// @native:ki-markdown
// @spec:130-ki-markdown
import { KiMarkdown } from '@kimen/react-native/ki-markdown';
import { tokens as checkbox } from '@kimen/react-native/theme/onmars/ki-checkbox';
import { tokens as divider } from '@kimen/react-native/theme/onmars/ki-divider';
import { tokens as markdown } from '@kimen/react-native/theme/onmars/ki-markdown';
import { tokens as note } from '@kimen/react-native/theme/onmars/ki-note';
import { expect, it, jest } from '@jest/globals';
import { screen, within } from '@testing-library/react-native';
import { I18nManager } from 'react-native';
import { first, hosts, renderThemed, styles } from './support.js';

const groups = [markdown, checkbox, note];

it('S11 paints the RTL quote edge with the logical indent and theme ink', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  await renderThemed(<KiMarkdown srcText="> ordinary quote" />, {
    groups,
    tokens: { 'ki-markdown-block-gap': 18, 'ki-focus-ring-width': 3, 'ki-text-high-em': '#301030' },
  });
  const quote = first(hosts('View').filter((view) => styles(view).borderStartWidth === 3));
  expect(styles(quote)).toMatchObject({
    borderStartWidth: 3,
    borderStartColor: '#301030',
    paddingStart: 18,
  });
  expect(styles(quote).borderEndWidth).toBeUndefined();
  expect(within(quote).getByText('ordinary quote')).toBeOnTheScreen();
  expect(styles(first(hosts('View'))).direction).toBe('rtl');
});

it('S15 paints each GitHub alert tone and leaves an unknown marker in the quote', async () => {
  await renderThemed(
    <KiMarkdown
      srcText={[
        '> [!NOTE]\n> Keep this',
        '> [!TIP]\n> Try this',
        '> [!IMPORTANT]\n> Review this',
        '> [!WARNING]\n> Watch this',
        '> [!CAUTION]\n> Stop here',
        '> [!OTHER]\n> Unknown marker',
      ].join('\n\n')}
    />,
    {
      groups,
      tokens: {
        'ki-note-info-bg': '#112233',
        'ki-note-success-bg': '#223344',
        'ki-note-bg': '#334455',
        'ki-note-warning-bg': '#445566',
        'ki-note-danger-bg': '#556677',
        'ki-markdown-muted-bg': '#667788',
      },
    },
  );
  const panel = (color: string) =>
    within(first(hosts('View').filter((view) => styles(view).backgroundColor === color)));
  expect(panel('#112233').getByText('Keep this')).toBeOnTheScreen();
  expect(panel('#223344').getByText('Try this')).toBeOnTheScreen();
  expect(panel('#334455').getByText('Review this')).toBeOnTheScreen();
  expect(panel('#445566').getByText('Watch this')).toBeOnTheScreen();
  expect(panel('#556677').getByText('Stop here')).toBeOnTheScreen();
  expect(panel('#667788').getByText('Unknown marker')).toBeOnTheScreen();
  expect(screen.queryByText(/\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION|OTHER)\]/u)).toBeNull();
});

it('S16 paints all three thematic breaks and preserves the underlined heading', async () => {
  await renderThemed(
    <KiMarkdown srcText={'Before\n\n---\n\nNext\n\n***\n\nMore\n\n___\n\nTitle\n---'} />,
    {
      groups: [...groups, divider],
      tokens: { 'ki-text-high-em': '#301030', 'ki-divider-thickness': 3 },
    },
  );
  const separators = hosts('View').filter(({ props }) => props.role === 'separator');
  expect(separators).toHaveLength(3);
  for (const separator of separators) {
    const line = first(separator.queryAll((node) => styles(node).backgroundColor === '#301030'));
    expect(styles(line).height).toBe(3);
  }
  expect(screen.getByRole('header', { name: 'Title' })).toBeOnTheScreen();
});

it('S17 gives task, ordered and unordered list items a shared leading column', async () => {
  await renderThemed(<KiMarkdown srcText={'- [x] Complete\n\n1. First\n\n- Bullet'} />, {
    groups,
    tokens: { 'ki-markdown-list-indent': 56 },
  });
  const items = hosts('View').filter(({ props }) => props.role === 'listitem');
  expect(items).toHaveLength(3);
  for (const [index, title] of ['Complete', 'First', 'Bullet'].entries()) {
    const item = first(items.slice(index));
    const marker = first(item.queryAll((node) => styles(node).minWidth === 56));
    const prose = first(item.queryAll((node) => styles(node).flex === 1));
    expect(styles(item).flexDirection).toBe('row');
    expect(within(prose).getByText(title)).toBeOnTheScreen();
    expect(within(marker).queryByText(title)).toBeNull();
  }
});
