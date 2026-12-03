// @native:ki-markdown
// @spec:130-ki-markdown
import { KiMarkdown } from '@kimen/react-native/ki-markdown';
import { tokens as markdown } from '@kimen/react-native/theme/onmars/ki-markdown';
import { tokens as checkbox } from '@kimen/react-native/theme/onmars/ki-checkbox';
import { expect, it, jest } from '@jest/globals';
import { screen, within } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { first, hosts, renderThemed } from './support.js';

const source = '| Name | Value |\n| --- | --- |\n| First | Second |';

it.each([
  ['ios', 'columnheader', 'First'],
  ['android', 'heading', 'Name: First'],
] as const)(
  'S8 exposes the table columns and cells on %s',
  async (platform, header, firstLabel) => {
    jest.replaceProperty(Platform, 'OS', platform);
    await renderThemed(<KiMarkdown srcText={source} />, { groups: [markdown, checkbox] });
    expect(screen.getByRole(header, { name: 'Name' })).toBeOnTheScreen();
    const cell = screen.getByRole('cell', { name: firstLabel });
    const table = first(hosts('View').filter(({ props }) => props.role === 'table'));
    const rows = table.queryAll(({ props }) => props.role === 'row');
    expect(rows).toHaveLength(2);
    expect(within(first(rows.slice(1))).getByText('First')).toBe(cell);
  },
);
