// @spec:107-interactive-list
// @native:ki-list
// @native:ki-list-item
import { expect, it, jest } from '@jest/globals';
import { screen, userEvent } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { KiList } from '@kimen/react-native/ki-list';
import type { KiListProps } from '@kimen/react-native/ki-list';
import { KiListItem } from '@kimen/react-native/ki-list-item';
import { tokens } from '@kimen/react-native/theme/onmars/ki-list';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { renderThemed, state, styles, themed } from './support.js';

const theme = { groups: [tokens] };
const row = (key: string, value: string, label: string, selected = false) => (
  <KiListItem key={key} value={value} selected={selected}>
    {label}
  </KiListItem>
);
const choice = (name: string) => screen.getByLabelText(name);
const checked = (name: string) => state(choice(name)).checked ?? state(choice(name)).selected;

it.each([
  ['keyed', true, [false, true]],
  ['unkeyed', false, [false, true]],
] as const)(
  'S2 keeps selection on the original option when prepending a %s duplicate',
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

it('S2 keeps an unkeyed value selected when its label changes and another value is inserted', async () => {
  const change = jest.fn();
  const feed = (label: string, insert: boolean) => (
    <KiList selection="single" value="a" onKiChange={change}>
      {insert && <KiListItem value="b">Added</KiListItem>}
      <KiListItem value="a">{label}</KiListItem>
    </KiList>
  );
  const view = await renderThemed(feed('Original', false), theme);
  expect(checked('Original')).toBe(true);
  await view.rerender(themed(feed('Renamed', true), theme));
  expect(checked('Added')).toBe(false);
  expect(checked('Renamed')).toBe(true);
  expect(change).not.toHaveBeenCalled();
});

it('S2 never transfers a selected row to an ambiguous unkeyed duplicate', async () => {
  const change = jest.fn();
  const feed = (labels: string[]) => (
    <KiList selection="single" value="a" onKiChange={change}>
      {labels.map((label) => (
        <KiListItem value="a">{label}</KiListItem>
      ))}
    </KiList>
  );
  const view = await renderThemed(feed(['Original']), theme);
  expect(checked('Original')).toBe(true);
  await view.rerender(themed(feed(['Arrival', 'Renamed']), theme));
  expect([checked('Arrival'), checked('Renamed')]).toEqual([false, false]);
  expect(change).not.toHaveBeenCalled();
});

it.each(['single', 'multiple'] as const)(
  '[107 S24] paints %s selection marks as the controls they stand for',
  async (selection) => {
    await renderThemed(
      <KiList label="Choices" selection={selection}>
        {row('a', 'a', 'Alpha', true)}
        {row('b', 'b', 'Beta')}
      </KiList>,
      theme,
    );
    const colors = selectNativeTheme().tokens;
    const mark = (name: string) => {
      const [node] = choice(name).queryAll(
        (host) => Number(styles(host).borderWidth) > 0 && Number(styles(host).width) > 0,
      );
      if (!node) throw new Error('Missing selection mark');
      return styles(node);
    };
    const ink = colors['ki-surface-primary-med-em'];
    expect(mark('Alpha')).toMatchObject({ backgroundColor: ink, borderColor: ink });
    expect(mark('Beta')).toMatchObject({
      backgroundColor: colors['ki-surface-s0'],
      borderColor: colors['ki-outline-control'],
    });
  },
);
