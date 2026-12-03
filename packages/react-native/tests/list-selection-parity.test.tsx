// @spec:107-interactive-list
// @native:ki-list
// @native:ki-list-item
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, it, jest } from '@jest/globals';
import { screen, userEvent } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { KiList } from '@kimen/react-native/ki-list';
import type { KiListProps } from '@kimen/react-native/ki-list';
import { KiListItem } from '@kimen/react-native/ki-list-item';
import { tokens } from '@kimen/react-native/theme/onmars/ki-list';
import { renderThemed, state, themed } from './support.js';

const theme = { groups: [tokens] };
const row = (key: string, value: string, label: string, selected = false) => (
  <KiListItem key={key} value={value} selected={selected}>
    {label}
  </KiListItem>
);
const choice = (name: string) => screen.getByLabelText(name);
const checked = (name: string) => state(choice(name)).checked ?? state(choice(name)).selected;

it('S2 documents React instance identity in the matrix, list guide, and README', () => {
  const spec = readFileSync(
    resolve(__dirname, '../../../specs/279-react-native-display-content/spec.md'),
    'utf8',
  );
  const guide = readFileSync(resolve(__dirname, '../docs/display-composites.md'), 'utf8');
  const readme = readFileSync(resolve(__dirname, '../README.md'), 'utf8');
  expect(spec).toMatch(
    /\| S2 \| Adapted \| [^\n]*Unkeyed arrays follow React's positional reconciliation/u,
  );
  expect(guide).toContain('Give rows stable keys when inserting, removing, or reordering them.');
  expect(readme).toMatch(
    /\[display composites guide\][^\n]*\n[^\n]*Give list rows a stable `key`\./u,
  );
  expect(readme).toContain('prepending a duplicate moves the visible selection');
});

it.each([
  ['keyed', true, [false, true]],
  ['unkeyed', false, [true, false]],
] as const)(
  'S2 keeps selection on the reconciled instance when prepending a %s duplicate',
  async (_, keyed, after) => {
    const change = jest.fn();
    function rows(labels: readonly string[]) {
      return (
        <KiList selection="single" value="a" onKiChange={change}>
          {labels.map((label) => (
            <KiListItem key={keyed ? label : undefined} value="a">
              {label}
            </KiListItem>
          ))}
        </KiList>
      );
    }
    const view = await renderThemed(rows(['Original']), theme);
    expect(checked('Original')).toBe(true);
    await view.rerender(themed(rows(['Added', 'Original']), theme));
    expect([checked('Added'), checked('Original')]).toEqual(after);
    expect(change).not.toHaveBeenCalled();
  },
);

it('S2 clears the normalized choice when two rows were authored selected', async () => {
  const change = jest.fn();
  await renderThemed(
    <KiList label="Choices" selection="single" onKiChange={change}>
      {row('a', 'a', 'Alpha', true)}
      {row('b', 'b', 'Beta', true)}
    </KiList>,
    theme,
  );
  expect([checked('Alpha'), checked('Beta')]).toEqual([true, false]);
  await userEvent.setup().press(choice('Alpha'));
  expect([checked('Alpha'), checked('Beta')]).toEqual([false, false]);
  expect(change.mock.calls).toEqual([[{ value: null }]]);
});

it('S2 keeps a resolved host value with its instance when a duplicate is inserted or removed', async () => {
  const change = jest.fn();
  const alpha = row('a', 'a', 'Alpha');
  const duplicate = row('dup', 'a', 'Duplicate');
  const viewFor = (children: ReactNode, value: KiListProps['value'] = 'a') => (
    <KiList label="Choices" selection="single" onKiChange={change} value={value}>
      {children}
    </KiList>
  );
  const view = await renderThemed(viewFor([alpha]), theme);
  expect(checked('Alpha')).toBe(true);
  await view.rerender(themed(viewFor([duplicate, alpha]), theme));
  expect([checked('Duplicate'), checked('Alpha')]).toEqual([false, true]);
  await view.rerender(themed(viewFor([duplicate]), theme));
  expect(checked('Duplicate')).toBe(false);
  await view.rerender(themed(viewFor([duplicate], null), theme));
  await view.rerender(themed(viewFor([duplicate], 'a'), theme));
  expect(checked('Duplicate')).toBe(true);
  expect(change).not.toHaveBeenCalled();
});

it('S2 keeps only unresolved host matches when a later row resolves the write', async () => {
  const change = jest.fn();
  const values = ['a', 'b'];
  const first = row('a', 'a', 'Alpha');
  const beta = row('b', 'b', 'Beta');
  const copy = row('duplicate', 'a', 'Copy');
  const viewFor = (children: ReactNode) => (
    <KiList label="Choices" selection="multiple" value={values} onKiChange={change}>
      {children}
    </KiList>
  );
  const view = await renderThemed(viewFor([first]), theme);
  await view.rerender(themed(viewFor([copy, first, beta]), theme));
  expect([checked('Copy'), checked('Alpha'), checked('Beta')]).toEqual([false, true, true]);
  expect(change).not.toHaveBeenCalled();
});

it('S2 resolves a host write against the row mounted by the same update', async () => {
  const change = jest.fn();
  const viewFor = (value: string | null, entry: ReactNode) => (
    <KiList label="Choices" selection="single" value={value} onKiChange={change}>
      {entry}
    </KiList>
  );
  const view = await renderThemed(viewFor(null, row('old', 'a', 'Outgoing')), theme);
  await view.rerender(themed(viewFor('a', row('new', 'a', 'Incoming')), theme));
  expect(checked('Incoming')).toBe(true);
  expect(change).not.toHaveBeenCalled();
});
