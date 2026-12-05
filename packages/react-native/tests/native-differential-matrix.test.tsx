import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { computeAriaValue } from '@testing-library/react-native/dist/helpers/accessibility';
import { useLayoutEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Pressable, Text } from 'react-native';

import { KiChip } from '@kimen/react-native/ki-chip';
import { KiCombobox } from '@kimen/react-native/ki-combobox';
import { KiCopyButton } from '@kimen/react-native/ki-copy-button';
import { KiList } from '@kimen/react-native/ki-list';
import { KiListItem } from '@kimen/react-native/ki-list-item';
import { KiOption } from '@kimen/react-native/ki-option';
import { KiSearch } from '@kimen/react-native/ki-search';
import { KiSearchSuggestion } from '@kimen/react-native/ki-search-suggestion';
import { KiSelect } from '@kimen/react-native/ki-select';
import { tokens as button } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens as icon } from '@kimen/react-native/theme/onmars/ki-icon';
import { tokens as iconButton } from '@kimen/react-native/theme/onmars/ki-icon-button';
import { tokens as chip } from '@kimen/react-native/theme/onmars/ki-chip';
import { tokens as combobox } from '@kimen/react-native/theme/onmars/ki-combobox';
import { tokens as copy } from '@kimen/react-native/theme/onmars/ki-copy-button';
import { tokens as list } from '@kimen/react-native/theme/onmars/ki-list';
import { tokens as item } from '@kimen/react-native/theme/onmars/ki-list-item';
import { tokens as option } from '@kimen/react-native/theme/onmars/ki-option';
import { tokens as search } from '@kimen/react-native/theme/onmars/ki-search';
import { tokens as suggestion } from '@kimen/react-native/theme/onmars/ki-search-suggestion';
import { tokens as select } from '@kimen/react-native/theme/onmars/ki-select';
import { tokens as spinner } from '@kimen/react-native/theme/onmars/ki-spinner';

import { display, exposedName, reading } from './native-parity-observation.js';
import { reducedMotionTheme, renderThemed, themed } from './support.js';
import type * as MockNativeHost from './timeline-host-mock.js';

jest.mock('react-native/Libraries/Text/Text', () => ({
  __esModule: true,
  default: jest
    .requireActual<typeof MockNativeHost>('./timeline-host-mock.js')
    .mockFabricHost('Text'),
}));

const settings = {
  groups: [
    button,
    icon,
    iconButton,
    chip,
    combobox,
    copy,
    list,
    item,
    option,
    search,
    suggestion,
    select,
    spinner,
  ],
  theme: reducedMotionTheme,
};

const captions = ['string', 'text', 'nested', 'custom', 'null', 'hidden'] as const;
const values = ['present', 'absent', 'empty'] as const;
const leadingSlots = ['none', 'start', 'add-start', 'remove-start'] as const;
const rowSlots = [
  ...leadingSlots,
  'trailing',
  'secondary',
  'add-trailing',
  'remove-trailing',
  'add-secondary',
  'remove-secondary',
] as const;
const selectionModes = ['none', 'single', 'multiple'] as const;
type Caption = (typeof captions)[number];
type Value = (typeof values)[number];
type Slot =
  | (typeof rowSlots)[number]
  | 'secondary-action'
  | 'add-secondary-action'
  | 'remove-secondary-action';
type Dimensions = readonly (readonly string[])[];

function products(axes: Dimensions): string[][] {
  return axes.reduce<string[][]>(
    (rows, axis) => rows.flatMap((row) => axis.map((choice) => [...row, choice])),
    [[]],
  );
}

function pairs(row: readonly string[]): string[] {
  return row.flatMap((left, axis) =>
    row
      .slice(axis + 1)
      .map((right, offset) => JSON.stringify([axis, offset + axis + 1, left, right])),
  );
}

function pairwise<const Axes extends Dimensions>(axes: Axes) {
  const available = products(axes).map((row) => ({ row, pairs: pairs(row) }));
  const missing = new Set(available.flatMap((candidate) => candidate.pairs));
  const rows = [];
  while (missing.size > 0) {
    // The product order breaks ties so case identifiers stay stable.
    let best = available[0];
    let coverage = 0;
    for (const candidate of available) {
      const covered = candidate.pairs.filter((pair) => missing.has(pair)).length;
      if (covered > coverage) {
        best = candidate;
        coverage = covered;
      }
    }
    if (!best || !coverage) throw new Error('Uncovered matrix pair');
    rows.push(best.row);
    for (const pair of best.pairs) missing.delete(pair);
  }
  return rows as { [Axis in keyof Axes]: Axes[Axis][number] }[];
}

function CustomCaption({ children }: { children: string }) {
  return <Text>{children}</Text>;
}

function NullCaption() {
  return null;
}

function OpaqueCaption() {
  return <Text>Acme Corporation</Text>;
}

function caption(kind: Caption | 'opaque'): ReactNode {
  switch (kind) {
    case 'string':
      return 'Acme';
    case 'text':
      return <Text>Acme</Text>;
    case 'nested':
      return (
        <Text>
          Ac<Text>me</Text>
        </Text>
      );
    case 'custom':
      return <CustomCaption>Acme</CustomCaption>;
    case 'opaque':
      return <OpaqueCaption />;
    case 'null':
      return <NullCaption />;
    case 'hidden':
      return (
        <Text accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          Acme
        </Text>
      );
  }
}

function value(kind: Value) {
  switch (kind) {
    case 'present':
      return { value: 'company-001' };
    case 'empty':
      return { value: '' };
    case 'absent':
      return {};
  }
}

function slotAt(slot: Slot, updated: boolean): string {
  if (slot.startsWith('add-')) return updated ? slot.slice(4) : 'none';
  if (slot.startsWith('remove-')) return updated ? 'none' : slot.slice(7);
  return slot;
}

function isTransition(slot: Slot): boolean {
  return slotAt(slot, false) !== slotAt(slot, true);
}

function editableCaption() {
  let edit: (() => void) | undefined;
  function Draft({ children }: { children: ReactNode }) {
    const [revision, setRevision] = useState(0);
    useLayoutEffect(() => {
      edit = () => {
        setRevision((value) => value + 1);
      };
      return () => {
        edit = undefined;
      };
    }, []);
    return (
      <>
        {typeof children === 'string' ? <Text>{children}</Text> : children}
        <Text
          testID="matrix-revision"
          style={{ display: 'none' }}
          accessibilityLabel={String(revision)}
        />
      </>
    );
  }
  const revision = () =>
    screen.queryByTestId('matrix-revision', { includeHiddenElements: true })?.props
      .accessibilityLabel ?? null;
  return { Draft, revision, edit: () => act(() => edit?.()) };
}

const cases: { name: string; observe: () => Promise<object> }[] = [];
const coverage: { component: string; axes: Dimensions; rows: Dimensions }[] = [];
function matrix<const Axes extends Dimensions>(
  component: string,
  axes: Axes,
  observe: (...choices: { [Axis in keyof Axes]: Axes[Axis][number] }) => Promise<object>,
) {
  const rows = pairwise(axes);
  coverage.push({ component, axes, rows });
  for (const row of rows)
    cases.push({ name: `Matrix ${component}/${row.join('/')}`, observe: () => observe(...row) });
}

async function observeListItem(
  kind: Caption,
  kindValue: Value,
  slot: Slot,
  link: 'unlinked' | 'linked',
  selection: (typeof selectionModes)[number],
) {
  const navigate = jest.fn();
  const change = jest.fn();
  const accessory = jest.fn();
  const stateful = editableCaption();
  const changing = isTransition(slot);
  const content = caption(kind);
  const settingsForRow = { ...settings, onNavigate: navigate };
  function row(updated: boolean) {
    const position = slotAt(slot, updated);
    const action = (
      <Pressable testID="matrix-action" role="button" onPress={accessory}>
        <Text>Accessory</Text>
      </Pressable>
    );
    return (
      <KiList selection={selection} onKiChange={change}>
        <KiListItem
          {...value(kindValue)}
          {...(link === 'linked' ? { href: '/company' } : {})}
          start={position === 'start' ? action : undefined}
          end={
            position === 'trailing' || (changing && !slot.endsWith('-trailing'))
              ? action
              : undefined
          }
          secondary={
            position.startsWith('secondary') ? (
              <>
                {position === 'secondary-action' && <Text>District</Text>}
                <Pressable testID="matrix-secondary" role="button" onPress={accessory}>
                  <Text>Detail</Text>
                </Pressable>
              </>
            ) : undefined
          }
        >
          {changing ? <stateful.Draft>{content}</stateful.Draft> : content}
        </KiListItem>
      </KiList>
    );
  }
  const mounted = await renderThemed(row(false), settingsForRow);
  const role =
    selection === 'none'
      ? link === 'linked'
        ? 'link'
        : 'listitem'
      : selection === 'single'
        ? 'radio'
        : 'checkbox';
  const target = () => screen.queryByRole(role);
  const original = target();
  if (changing) await stateful.edit();
  const edited = stateful.revision();
  if (changing) expect(edited).toBe('1');
  const displayedClosed = display();
  if (changing) await mounted.rerender(themed(row(true), settingsForRow));
  const updated = target();
  const statePreservation = changing
    ? { edited, after: stateful.revision(), sameTarget: original === updated }
    : null;
  const readingTargets = reading(undefined, exposedName);
  const accessibleName = updated ? exposedName(updated) : null;
  const actions = [
    ...screen.queryAllByTestId('matrix-action'),
    ...screen.queryAllByTestId('matrix-secondary'),
  ];
  for (const action of actions) await fireEvent.press(action);
  const accessoryNavigation = navigate.mock.calls.slice();
  if (updated) await fireEvent.press(updated);
  return {
    submittedValue: change.mock.calls,
    accessibleName,
    displayedClosed,
    displayedOpen: display(),
    readingTargets,
    press: {
      accessory: accessory.mock.calls.length,
      accessoryNavigation,
      navigation: navigate.mock.calls,
    },
    statePreservation,
    ...(slot.endsWith('secondary-action')
      ? { secondaryHint: updated?.props.accessibilityHint ?? null }
      : {}),
  };
}

matrix(
  'ListItem',
  [captions, values, rowSlots, ['unlinked', 'linked'], selectionModes],
  observeListItem,
);

matrix(
  'ListItem secondary action',
  [
    ['string', 'custom'],
    ['present', 'absent'],
    ['secondary-action', 'add-secondary-action', 'remove-secondary-action'],
    ['linked'],
    ['none'],
  ],
  observeListItem,
);

async function observePicker(
  component: 'Select' | 'Combobox',
  kind: Caption | 'opaque',
  kindValue: Value,
  slot: Slot,
  multiple = false,
  accessibilityLabel?: string,
) {
  const change = jest.fn();
  const stateful = editableCaption();
  const changing = isTransition(slot);
  const content = caption(kind);
  function picker(updated: boolean) {
    const entries = (
      <KiOption
        {...value(kindValue)}
        {...(accessibilityLabel ? { accessibilityLabel } : {})}
        start={slotAt(slot, updated) === 'start' ? <Text>Badge</Text> : undefined}
      >
        {changing ? <stateful.Draft>{content}</stateful.Draft> : content}
      </KiOption>
    );
    return component === 'Select' ? (
      <KiSelect label="Company" onChange={change}>
        {entries}
      </KiSelect>
    ) : (
      <KiCombobox label="Company" multiple={multiple} onChange={change}>
        {entries}
      </KiCombobox>
    );
  }
  const mounted = await renderThemed(picker(false), settings);
  const field = () => screen.getAllByRole('combobox')[0];
  const control = field();
  if (!control) throw new Error('Missing picker control');
  await fireEvent(control, component === 'Select' ? 'press' : 'focus');
  if (changing) await stateful.edit();
  const edited = stateful.revision();
  if (changing && component === 'Select') expect(edited).toBe('1');
  const original = screen.queryByRole('option');
  if (changing) await mounted.rerender(themed(picker(true), settings));
  const row = () => screen.queryByRole('option');
  const current = row();
  const paintedCaption = (target: NonNullable<typeof current>) =>
    display(target)
      .map((text) => (text.endsWith('\u2060') ? text.slice(0, -1) : text))
      .filter(Boolean);
  const statePreservation = changing
    ? { edited, after: stateful.revision(), sameTarget: original === current }
    : null;
  const readingTargets = reading(undefined, exposedName);
  const accessibleName = current ? exposedName(current) : null;
  const displayedOpen = current ? paintedCaption(current) : null;
  const search =
    (kind === 'null' || kind === 'opaque') && kindValue === 'present' ? 'company' : 'Ac';
  const editor = () =>
    component === 'Select'
      ? screen.getByDisplayValue('')
      : screen.getAllByRole('combobox').find(({ props }) => props.autoFocus === true);
  const searchField = editor();
  if (!searchField) throw new Error('Missing open picker editor');
  await fireEvent.changeText(searchField, search);
  const accepted = searchField.props.value === search;
  const searchText = { query: search, accepted, found: row() !== null };
  if (accepted) await fireEvent.changeText(searchField, '');
  const match = row();
  if (match) await fireEvent.press(match);
  const close = screen.queryByRole('button', { name: 'Close' });
  if (close) await fireEvent.press(close);
  const collapsed = field();
  const displayedClosed = collapsed
    ? {
        caption: paintedCaption(collapsed),
        input: collapsed.props.value ?? null,
        spokenValue: computeAriaValue(collapsed).text ?? null,
      }
    : null;
  const remove = screen.queryByRole('button', { name: /^Remove /u });
  const removalName = remove ? exposedName(remove) : null;
  if (remove) await fireEvent.press(remove);
  return {
    accessibleName,
    displayedOpen,
    displayedClosed,
    readingTargets,
    searchText,
    submittedValue: change.mock.calls,
    press: { chose: match !== null, removalName },
    statePreservation,
  };
}

matrix('Select', [captions, values, leadingSlots], (kind, kindValue, slot) =>
  observePicker('Select', kind, kindValue, slot),
);
matrix(
  'Combobox',
  [captions, values, leadingSlots, ['single', 'multiple']],
  (kind, kindValue, slot, selection) =>
    observePicker('Combobox', kind, kindValue, slot, selection === 'multiple'),
);

const spokenCaptions = [['custom', 'opaque'], values, ['none', 'start']] as const;
matrix('Select spoken caption', spokenCaptions, (kind, kindValue, slot) =>
  observePicker('Select', kind, kindValue, slot, false, 'Acme headquarters'),
);
matrix('Combobox spoken caption', spokenCaptions, (kind, kindValue, slot) =>
  observePicker('Combobox', kind, kindValue, slot, false, 'Acme headquarters'),
);

matrix(
  'Combobox removal names',
  [
    ['same', 'different'],
    ['hidden', 'spoken'],
  ],
  async (captionsMatch, speech) => {
    const change = jest.fn();
    const entries = [
      { value: 'acme-001', label: 'Acme', name: 'Acme in Europe' },
      {
        value: 'acme-002',
        label: captionsMatch === 'same' ? 'Acme' : 'Globex',
        name: 'Acme in Asia',
      },
    ];
    await renderThemed(
      <KiCombobox
        label="Company"
        multiple
        value={entries.map(({ value }) => value)}
        onChange={change}
      >
        {entries.map(({ value, label, name }) => (
          <KiOption
            key={value}
            value={value}
            {...(speech === 'spoken' ? { accessibilityLabel: name } : {})}
          >
            <Text accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              {label}
            </Text>
          </KiOption>
        ))}
      </KiCombobox>,
      settings,
    );
    const controls = screen.getAllByRole('button', { name: /^Remove /u });
    const accessibleName = controls.map(exposedName);
    const displayedClosed = display();
    const readingTargets = reading(undefined, exposedName);
    const second = controls[1];
    if (!second) throw new Error('Missing second removal action');
    await fireEvent.press(second);
    return { accessibleName, displayedClosed, readingTargets, submittedValue: change.mock.calls };
  },
);

matrix(
  'Chip',
  [captions, values, leadingSlots, ['assist', 'filter', 'input']],
  async (kind, kindValue, slot, type) => {
    const activate = jest.fn();
    const select = jest.fn();
    const remove = jest.fn<NonNullable<Parameters<typeof KiChip>[0]['onKiRemove']>>();
    const changing = isTransition(slot);
    const stateful = editableCaption();
    const content = caption(kind);
    const chip = (updated: boolean) => (
      <KiChip
        {...value(kindValue)}
        type={type}
        removable
        start={slotAt(slot, updated) === 'start' ? <Text>Badge</Text> : undefined}
        onKiActivate={activate}
        onKiChange={select}
        onKiRemove={remove}
      >
        {changing ? <stateful.Draft>{content}</stateful.Draft> : content}
      </KiChip>
    );
    const mounted = await renderThemed(chip(false), settings);
    if (changing) await stateful.edit();
    const edited = stateful.revision();
    if (changing) expect(edited).toBe('1');
    const displayedClosed = display();
    if (changing) await mounted.rerender(themed(chip(true), settings));
    const statePreservation = changing ? { edited, after: stateful.revision() } : null;
    const readingTargets = reading(undefined, exposedName);
    const displayedOpen = display();
    const targets = [...screen.queryAllByRole('button'), ...screen.queryAllByRole('checkbox')];
    const accessibleName = targets.map(exposedName);
    for (const target of targets) await fireEvent.press(target);
    return {
      accessibleName,
      displayedClosed,
      displayedOpen,
      readingTargets,
      statePreservation,
      submittedValue: { activate: activate.mock.calls, remove: remove.mock.calls },
      press: {
        changed: select.mock.calls,
        activations: activate.mock.calls.length,
        removals: remove.mock.calls.length,
      },
    };
  },
);

matrix('SearchSuggestion', [captions, values], async (kind, kindValue) => {
  const choose = jest.fn();
  const remove = jest.fn();
  const query = 'Ac';
  await renderThemed(
    <KiSearch mode="docked" open value={query} onKiSearch={choose} onKiRemoveRecent={remove}>
      <KiSearchSuggestion {...value(kindValue)} recent>
        {caption(kind)}
      </KiSearchSuggestion>
    </KiSearch>,
    settings,
  );
  const row = screen.queryByRole('option');
  const button = screen.queryByRole('button', { name: /^Remove /u });
  const readingTargets = reading(undefined, exposedName);
  const accessibleName = [row, button].map((target) => (target ? exposedName(target) : null));
  const displayedOpen = display();
  const searchText = screen.getByRole('searchbox').props.value;
  if (row) await fireEvent.press(row);
  if (button) await fireEvent.press(button);
  return {
    accessibleName,
    displayedOpen,
    displayedClosed: display(),
    readingTargets,
    searchText,
    submittedValue: { choose: choose.mock.calls, remove: remove.mock.calls },
    press: { chose: row !== null, removed: button !== null },
  };
});

matrix('CopyButton', [captions, values], async (kind, kindValue) => {
  const copy = jest.fn();
  const write = jest.fn<(text: string) => void>();
  await renderThemed(
    <KiCopyButton {...value(kindValue)} onKiCopy={copy} writeClipboard={write}>
      {caption(kind)}
    </KiCopyButton>,
    settings,
  );
  const target = screen.getByRole('button');
  const accessibleName = exposedName(target);
  const readingTargets = reading(undefined, exposedName);
  const displayedClosed = display();
  await fireEvent.press(target);
  return {
    accessibleName,
    displayedClosed,
    displayedOpen: display(),
    readingTargets,
    submittedValue: copy.mock.calls,
    press: write.mock.calls,
  };
});

it.each(coverage)('covers every pair of $component dimensions', ({ axes, rows }) => {
  expect(new Set(rows.flatMap(pairs))).toEqual(new Set(products(axes).flatMap(pairs)));
});

const results: Record<string, object> = {};
it.each(cases)('$name', async ({ name, observe }) => {
  results[name] = await observe();
});
afterAll(() => {
  if (process.env.KIMEN_NATIVE_PARITY_CAPTURE)
    writeFileSync(
      join(process.env.KIMEN_NATIVE_PARITY_CAPTURE, 'matrix.json'),
      JSON.stringify(results),
    );
});
