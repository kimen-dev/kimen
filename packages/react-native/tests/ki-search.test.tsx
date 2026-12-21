// @native:ki-search
// @spec:099-ki-search

import { renderAuthoredForm } from './authored-form-support.js';
import { increasedTheme } from './visual-contrast.fixture.js';
import { expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen, within } from '@testing-library/react-native';
import { startTransition, useState } from 'react';
import { AccessibilityInfo, BackHandler, I18nManager, Platform, Text } from 'react-native';
import { KiInput } from '@kimen/react-native/ki-input';
import { tokens as inputTokens } from '@kimen/react-native/theme/onmars/ki-input';
import { KiSearch } from '@kimen/react-native/ki-search';
import { KiSearchSuggestion } from '@kimen/react-native/ki-search-suggestion';
import { tokens } from '@kimen/react-native/theme/onmars/ki-search';
import { action, modal, modalContainer } from './overlay-support.js';
import { announce, hosts, renderThemed, styles, themed } from './support.js';

const groups = [tokens];
const searchModes = ['docked', 'fullscreen'] as const;
const suggestions = [
  <KiSearchSuggestion key="p" value="paris">
    Paris
  </KiSearchSuggestion>,
  <KiSearchSuggestion key="r" value="rome">
    Rome
  </KiSearchSuggestion>,
];

function searchEditor(mode: (typeof searchModes)[number]) {
  const view = mode === 'fullscreen' ? within(modalContainer()) : screen;
  return view.getByRole('searchbox');
}

function recentRemoval(name: RegExp) {
  return screen.getByRole('button', { name }).props.onAccessibilityTap as () => void;
}

it('S1 S8 S12 S13 opens a named docked editor and requests only the final query', async () => {
  jest.useFakeTimers();
  try {
    const input = jest.fn();
    const search = jest.fn();
    const speak = announce();
    await renderThemed(
      <KiSearch mode="docked" label="City search" onKiInput={input} onKiSearch={search}>
        {suggestions}
      </KiSearch>,
      { groups },
    );
    const field = screen.getByRole('searchbox', { name: 'City search' });
    await fireEvent.changeText(field, 'pa');
    await act(() => jest.advanceTimersByTimeAsync(150));
    await fireEvent.changeText(field, 'pari');
    await act(() => jest.advanceTimersByTimeAsync(200));
    expect(input).toHaveBeenCalledTimes(1);
    expect(input).toHaveBeenCalledWith({ value: 'pari', requestId: 2 });
    expect(speak).toHaveBeenCalledWith('2 suggestions', { queue: true });
    await fireEvent(field, 'submitEditing');
    expect(search).toHaveBeenCalledWith({ value: 'pari' });
  } finally {
    jest.useRealTimers();
  }
});

it('S2 S3 S6 S7 activates a focused suggestion and keeps results available alongside loading', async () => {
  const search = jest.fn();
  await renderThemed(
    <KiSearch
      mode="docked"
      open
      loading
      onKiSearch={search}
      results={
        <>
          {'Matching cities'}
          {2}
          <Text>From the host</Text>
        </>
      }
    >
      {suggestions}
    </KiSearch>,
    { groups },
  );
  expect(screen.getByText('Loading suggestions')).toBeTruthy();
  expect(screen.getByText('Matching cities2')).toBeTruthy();
  expect(screen.getByText('From the host')).toBeTruthy();
  const paris = screen.getByRole('option', { name: 'Paris' });
  expect(paris.props.focusable).toBe(true);
  await fireEvent(paris, 'focus');
  expect(search).not.toHaveBeenCalled();
  await fireEvent(paris, 'accessibilityTap');
  expect(search).toHaveBeenCalledTimes(1);
  expect(search).toHaveBeenCalledWith({ value: 'paris' });
});

it('S4 S9 S10 S14 S18 S20 supports compact auto presentation and platform dismissals', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  const clear = jest.fn();
  const ui = (mode: 'auto' | 'fullscreen') => (
    <KiSearch mode={mode} onKiClear={clear}>
      {suggestions}
    </KiSearch>
  );
  const view = await renderThemed(ui('fullscreen'), { groups });
  await fireEvent.changeText(screen.getByRole('searchbox'), 'par');
  expect(modal().props.animationType).toBe('none');
  expect(hosts('View').some((view) => styles(view).direction === 'rtl')).toBe(true);
  await fireEvent(modalContainer(), 'accessibilityEscape');
  expect(clear).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('option', { name: 'Paris' })).toBeTruthy();
  await fireEvent(modal(), 'requestClose');
  expect(screen.queryByRole('option')).toBeNull();

  await view.rerender(
    themed(ui('auto'), { groups, tokens: { 'ki-layout-grid-fixed-breakpoint': 10000 } }),
  );
  await fireEvent.changeText(screen.getByRole('searchbox'), '');
  expect(modal().props.visible).toBe(true);
  await fireEvent.press(action('Back'));
  expect(screen.queryByRole('option')).toBeNull();
});

it('S17 S19 S23 S24 S25 S26 S27 S29 S30 S31 S32 S33 applies generated field, focus, density and panel values', async () => {
  const settings = {
    groups,
    density: 'touch' as const,
    tokens: {
      'ki-search-bar-bg': '#123456',
      'ki-search-bar-focus-bg': '#234567',
      'ki-search-view-bg': '#345678',
      'ki-search-control-radius': 9,
      'ki-search-input-touch-size': 19,
    },
  };
  const view = await renderThemed(
    <KiSearch mode="docked" value="Par" open>
      {suggestions}
    </KiSearch>,
    settings,
  );
  const field = screen.getByRole('searchbox');
  expect(styles(field).fontSize).toBe(19);
  expect(styles(field).minHeight).toBeGreaterThanOrEqual(44);
  expect(styles(action('Clear search')).borderRadius).toBe(9);
  expect(styles(screen.getByRole('option', { name: 'Paris' })).minHeight).toBeGreaterThanOrEqual(
    44,
  );
  expect(hosts('View').map(styles)).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ backgroundColor: '#123456' }),
      expect.objectContaining({ backgroundColor: '#345678' }),
    ]),
  );
  await fireEvent(field, 'focus');
  expect(hosts('View').map(styles)).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ backgroundColor: '#234567', outlineWidth: expect.any(Number) }),
    ]),
  );
  await view.rerender(
    themed(
      <KiSearch mode="fullscreen" open>
        {suggestions}
      </KiSearch>,
      settings,
    ),
  );
  expect(styles(action('Back')).minHeight).toBeGreaterThanOrEqual(44);
  await fireEvent(action('Back'), 'focus');
  expect(styles(action('Back')).outlineWidth).toBeGreaterThan(0);
});

it('S10 S14 leaves fullscreen closed when a suggestion and editor event are queued', async () => {
  const search = jest.fn();
  await renderThemed(
    <KiSearch mode="fullscreen" open onKiSearch={search}>
      {suggestions}
    </KiSearch>,
    { groups },
  );
  const input = screen.getAllByRole('searchbox').find((field) => field.props.autoFocus);
  const edit = input?.props.onChangeText as (value: string) => void;
  const activate = screen.getByRole('option', { name: 'Rome' }).props
    .onAccessibilityTap as () => void;
  await fireEvent.press(action('Back'));
  await act(() => {
    edit('rome');
    activate();
  });
  expect(search).not.toHaveBeenCalled();
  expect(screen.queryByRole('option')).toBeNull();
});

it('S1 keeps the current suggestion batch when an earlier request resolves later', async () => {
  jest.useFakeTimers();
  try {
    const requests: { value: string; requestId: number }[] = [];
    const sample = (suggestionsRequestId?: number, label?: string) => (
      <KiSearch
        mode="docked"
        {...(suggestionsRequestId === undefined ? {} : { suggestionsRequestId })}
        onKiInput={(request) => requests.push(request)}
      >
        {label && <KiSearchSuggestion value={label}>{label}</KiSearchSuggestion>}
      </KiSearch>
    );
    const view = await renderThemed(sample(), { groups });
    const field = screen.getByRole('searchbox');
    await fireEvent.changeText(field, 'old');
    await act(() => jest.advanceTimersByTimeAsync(199));
    expect(requests).toEqual([]);
    await act(() => jest.advanceTimersByTimeAsync(1));
    await fireEvent.changeText(field, 'new');
    await act(() => jest.advanceTimersByTimeAsync(200));
    await view.rerender(themed(sample(2, 'new result'), { groups }));
    expect(screen.getByRole('option', { name: 'new result' })).toBeTruthy();
    await view.rerender(themed(sample(1, 'old result'), { groups }));
    expect(screen.getByRole('option', { name: 'new result' })).toBeTruthy();
    expect(screen.queryByRole('option', { name: 'old result' })).toBeNull();
    expect(requests).toEqual([
      { value: 'old', requestId: 1 },
      { value: 'new', requestId: 2 },
    ]);
  } finally {
    jest.useRealTimers();
  }
});

it('S1 retires the local search draft after a host update and never revives it', async () => {
  const view = await renderThemed(<KiSearch mode="docked" value="a" />, { groups });
  await fireEvent.changeText(screen.getByRole('searchbox'), 'draft');
  expect(screen.getByDisplayValue('draft')).toBeTruthy();
  await view.rerender(themed(<KiSearch mode="docked" value="b" />, { groups }));
  expect(screen.getByDisplayValue('b')).toBeTruthy();
  await view.rerender(themed(<KiSearch mode="docked" value="a" />, { groups }));
  expect(screen.getByDisplayValue('a')).toBeTruthy();
});

it('S1 accepts the active batch when a controlled host echoes the query', async () => {
  jest.useFakeTimers();
  try {
    function Controlled() {
      const [batch, setBatch] = useState<{ value: string; requestId: number }>();
      return (
        <KiSearch
          mode="docked"
          value={batch?.value ?? ''}
          {...(batch ? { suggestionsRequestId: batch.requestId } : {})}
          onKiInput={setBatch}
        >
          {batch && <KiSearchSuggestion value={batch.value}>Personal result</KiSearchSuggestion>}
        </KiSearch>
      );
    }
    await renderThemed(<Controlled />, { groups });
    await fireEvent.changeText(screen.getByRole('searchbox'), 'personal');
    await act(() => jest.advanceTimersByTimeAsync(200));
    expect(screen.getByDisplayValue('personal')).toBeTruthy();
    expect(screen.getByRole('option', { name: 'Personal result' })).toBeTruthy();
  } finally {
    jest.useRealTimers();
  }
});

it('S1 S7 ignores queued option activation from a superseded request batch', async () => {
  const search = jest.fn();
  const sample = (id?: number) => (
    <KiSearch
      mode="docked"
      onKiSearch={search}
      {...(id === undefined ? {} : { suggestionsRequestId: id })}
    >
      {id === 1 && <KiSearchSuggestion value="Old result">Old result</KiSearchSuggestion>}
    </KiSearch>
  );
  const view = await renderThemed(sample(), { groups });
  await fireEvent.changeText(screen.getByRole('searchbox'), 'old');
  await view.rerender(themed(sample(1), { groups }));
  const activate = screen.getByRole('option', { name: 'Old result' }).props
    .onAccessibilityTap as () => void;
  await fireEvent.changeText(screen.getByRole('searchbox'), 'new');
  expect(screen.queryByRole('option', { name: 'Old result' })).toBeNull();
  await act(() => {
    activate();
  });
  expect(search).not.toHaveBeenCalled();
  expect(screen.getByDisplayValue('new')).toBeTruthy();
});

it('S1 S7 ignores queued recent removal after a newer edit, even when the row survives', async () => {
  const remove = jest.fn();
  await renderThemed(
    <KiSearch mode="docked" open onKiRemoveRecent={remove}>
      <KiSearchSuggestion value="Rome" recent>
        Rome
      </KiSearchSuggestion>
    </KiSearch>,
    { groups },
  );
  const button = () => screen.getByRole('button', { name: /remove.*Rome/iu });
  const queued = button().props.onAccessibilityTap as () => void;
  await fireEvent.changeText(screen.getByRole('searchbox'), 'new');
  await act(() => {
    queued();
  });
  expect(remove).not.toHaveBeenCalled();
  expect(screen.getByDisplayValue('new')).toBeTruthy();
  await fireEvent(button(), 'accessibilityTap');
  expect(remove.mock.calls).toEqual([[{ value: 'Rome' }]]);
});

it.each(
  searchModes.flatMap((mode) => [true, false].map((removeFirst) => [mode, removeFirst] as const)),
)(
  'S11 accepts %s recent removal only before a same-batch edit (remove first: %s)',
  async (mode, removeFirst) => {
    const remove = jest.fn();
    await renderThemed(
      <KiSearch mode={mode} open onKiRemoveRecent={remove}>
        <KiSearchSuggestion value="Rome" recent>
          Rome
        </KiSearchSuggestion>
      </KiSearch>,
      { groups },
    );
    const removeButton = () => screen.queryByRole('button', { name: /remove.*Rome/iu });
    const activate = removeButton()?.props.onAccessibilityTap as () => void;
    const edit = searchEditor(mode).props.onChangeText as (value: string) => void;
    await act(() => {
      if (removeFirst) activate();
      edit('Berlin');
      if (!removeFirst) activate();
    });
    expect(searchEditor(mode)).toHaveProp('value', 'Berlin');
    expect(remove.mock.calls).toEqual(removeFirst ? [[{ value: 'Rome' }]] : []);
    expect(removeButton() === null).toBe(removeFirst);
  },
);

it.each(searchModes)(
  'S11 notifies the host when a same-batch edit unmounts an accepted %s removal',
  async (mode) => {
    const remove = jest.fn();
    const sample = (id?: number) => (
      <KiSearch
        mode={mode}
        onKiRemoveRecent={remove}
        {...(id === undefined ? {} : { suggestionsRequestId: id })}
      >
        {id === 1 && (
          <KiSearchSuggestion value="Rome" recent>
            Rome
          </KiSearchSuggestion>
        )}
      </KiSearch>
    );
    const view = await renderThemed(sample(), { groups });
    await fireEvent.changeText(screen.getByRole('searchbox'), 'Rom');
    await view.rerender(themed(sample(1), { groups }));
    const activate = screen.getByRole('button', { name: /remove.*Rome/iu }).props
      .onAccessibilityTap as () => void;
    const edit = searchEditor(mode).props.onChangeText as (value: string) => void;
    await act(() => {
      activate();
      edit('Berlin');
    });
    expect(screen.queryByRole('option', { name: 'Rome' })).toBeNull();
    expect(searchEditor(mode)).toHaveProp('value', 'Berlin');
    expect(remove.mock.calls).toEqual([[{ value: 'Rome' }]]);
  },
);

it.each(searchModes)('S11 delivers accepted %s removals at both React priorities', async (mode) => {
  const remove = jest.fn();
  await renderThemed(
    <KiSearch mode={mode} open onKiRemoveRecent={remove}>
      <KiSearchSuggestion value="Barcelona" recent>
        Barcelona
      </KiSearchSuggestion>
      <KiSearchSuggestion value="Bilbao" recent>
        Bilbao
      </KiSearchSuggestion>
    </KiSearch>,
    { groups },
  );
  const removeBarcelona = recentRemoval(/remove.*Barcelona/iu);
  const removeBilbao = recentRemoval(/remove.*Bilbao/iu);
  const edit = searchEditor(mode).props.onChangeText as (value: string) => void;
  await act(() => {
    startTransition(removeBarcelona);
    removeBilbao();
    edit('Berlin');
  });
  expect(searchEditor(mode)).toHaveProp('value', 'Berlin');
  expect(screen.queryAllByRole('option')).toHaveLength(0);
  expect(remove).toHaveBeenCalledTimes(2);
  expect(remove).toHaveBeenCalledWith({ value: 'Barcelona' });
  expect(remove).toHaveBeenCalledWith({ value: 'Bilbao' });
});

it.each(searchModes)(
  'S11 delivers an accepted %s removal to its original callback',
  async (mode) => {
    const native = jest.requireActual<{ findNodeHandle: unknown }>('react-native');
    jest
      .spyOn(native, 'findNodeHandle', 'get')
      .mockReturnValue(({ props }: { props: { role?: string; autoFocus?: boolean } }) => {
        if (props.role !== 'searchbox') return null;
        return props.autoFocus ? 102 : 101;
      });
    const focus = jest
      .spyOn(AccessibilityInfo, 'setAccessibilityFocus')
      .mockImplementation(() => undefined);
    const editorTag = mode === 'fullscreen' ? 102 : 101;
    const original = jest.fn();
    const replacement = jest.fn();
    const recent = [
      <KiSearchSuggestion key="valencia" value="Valencia" recent>
        Valencia
      </KiSearchSuggestion>,
      <KiSearchSuggestion key="granada" value="Granada" recent>
        Granada
      </KiSearchSuggestion>,
    ];
    const sample = (onKiRemoveRecent: typeof original) => (
      <KiSearch mode={mode} open onKiRemoveRecent={onKiRemoveRecent}>
        {recent}
      </KiSearch>
    );
    const view = await renderThemed(sample(original), { groups });
    focus.mockClear();
    const removeValencia = recentRemoval(/remove.*Valencia/iu);
    const removeGranada = recentRemoval(/remove.*Granada/iu);
    await act(async () => {
      removeValencia();
      expect(original).not.toHaveBeenCalled();
      await view.rerender(themed(sample(replacement), { groups }));
    });
    expect(screen.queryByRole('option', { name: 'Valencia' })).toBeNull();
    expect(original.mock.calls).toEqual([[{ value: 'Valencia' }]]);
    expect(replacement).not.toHaveBeenCalled();
    expect(focus.mock.calls).toEqual([[editorTag]]);

    await act(removeGranada);
    expect(screen.queryByRole('option', { name: 'Granada' })).toBeNull();
    expect(replacement.mock.calls).toEqual([[{ value: 'Granada' }]]);
    expect(original).toHaveBeenCalledTimes(1);
    expect(focus.mock.calls).toEqual([[editorTag], [editorTag]]);
  },
);

it('S10 S14 honors a host close after the host echoed a local search opening', async () => {
  const sample = (open: boolean) => (
    <KiSearch mode="docked" open={open}>
      <KiSearchSuggestion value="r">Rome</KiSearchSuggestion>
    </KiSearch>
  );
  const view = await renderThemed(sample(false), { groups });
  await fireEvent(screen.getByRole('searchbox'), 'focus');
  expect(screen.getByRole('option', { name: 'Rome' })).toBeTruthy();
  await view.rerender(themed(sample(true), { groups }));
  await view.rerender(themed(sample(false), { groups }));
  expect(screen.queryByRole('option')).toBeNull();
});

it('S9 S10 handles Android Back in the docked search without leaving the screen', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const addBackHandler = jest.spyOn(BackHandler, 'addEventListener').mockClear();
  const clear = jest.fn();
  await renderThemed(<KiSearch mode="docked" open value="dialog" onKiClear={clear} />, { groups });
  const search = screen.getByRole('searchbox');
  const pressBack = async () => {
    const back = addBackHandler.mock.calls.at(-1)?.[1];
    expect(back).toBeDefined();
    await act(() => {
      expect(back?.({ type: 'hardwareBackPress', timeStamp: 0 })).toBe(true);
    });
  };
  await pressBack();
  expect(search).toHaveDisplayValue('');
  expect(search).toHaveProp('accessibilityState', expect.objectContaining({ expanded: true }));
  expect(clear).toHaveBeenCalledTimes(1);
  await pressBack();
  expect(search).toHaveProp('accessibilityState', expect.objectContaining({ expanded: false }));
  expect(clear).toHaveBeenCalledTimes(1);
});

it('S15 S16 submits the current query and resets to the starting query', async () => {
  const form = await renderAuthoredForm(<KiSearch name="q" label="Find" />, groups);
  await fireEvent.changeText(screen.getByRole('searchbox', { name: 'Find' }), 'Rome');
  await form.submit();
  expect(form.submitted).toHaveBeenCalledWith({ values: { q: 'Rome' } });
  await form.reset();
  expect(await form.entries()).toEqual([['q', '']]);
});

it('S15 submits the displayed query after an edit with no host echo', async () => {
  const form = await renderAuthoredForm(<KiSearch name="q" label="Find" value="Rome" />, groups);
  const input = screen.getByRole('searchbox', { name: 'Find' });
  await fireEvent.changeText(input, 'Paris');
  expect(input.props.value).toBe('Paris');
  await form.submit();
  expect(form.submitted).toHaveBeenCalledWith({ values: { q: 'Paris' } });
});

it('S16 restores the host query on reset after a local edit', async () => {
  const form = await renderAuthoredForm(<KiSearch name="q" label="Find" value="Rome" />, groups);
  const input = screen.getByRole('searchbox', { name: 'Find' });
  await fireEvent.changeText(input, 'Paris');
  expect(input).toHaveProp('value', 'Paris');
  await form.reset();
  expect(input).toHaveProp('value', 'Rome');
  await form.submit();
  expect(form.submitted.mock.calls).toEqual([[{ values: { q: 'Rome' } }]]);
});

it('S28 repaints the docked search bar and a medium input with matching hover fill and edge', async () => {
  const surface = (field: ReturnType<typeof searchEditor>) => {
    let node = field.parent;
    while (node && !styles(node).borderColor) node = node.parent;
    if (!node) throw new Error('Expected the editor surface');
    return node;
  };
  await renderThemed(
    <>
      <KiSearch mode="docked" />
      <KiInput label="Reference" size="md" />
    </>,
    { groups: [tokens, inputTokens] },
  );
  const search = surface(searchEditor('docked'));
  const input = surface(screen.getByLabelText('Reference'));
  const rest = styles(search).borderColor;
  await fireEvent(search, 'pointerEnterCapture', { nativeEvent: { pointerType: 'mouse' } });
  expect(styles(search).borderColor).not.toBe(rest);
  await fireEvent(input, 'pointerEnterCapture', { nativeEvent: { pointerType: 'mouse' } });
  expect(styles(search)).toMatchObject({
    backgroundColor: styles(input).backgroundColor,
    borderColor: styles(input).borderColor,
  });
});

it('S19 paints the increased-contrast focus outline around the search field', async () => {
  await renderThemed(<KiSearch mode="docked" />, { groups, theme: increasedTheme });
  const field = screen.getByRole('searchbox');
  await fireEvent(field, 'focus');
  const tokens = increasedTheme().tokens;
  expect(hosts('View').map(styles)).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        outlineColor: tokens['ki-focus-ring-color'],
        outlineWidth: tokens['ki-focus-ring-width'],
      }),
    ]),
  );
});

it('S24 elevates the docked suggestions and strengthens their boundary in increased contrast', async () => {
  await renderThemed(
    <KiSearch mode="docked" open>
      {suggestions}
    </KiSearch>,
    {
      groups,
      theme: increasedTheme,
    },
  );
  // The list is a container, leaving its option rows individually accessible.
  const list = screen.getByLabelText('Suggestions');
  expect(list).toHaveProp('role', 'list');
  expect(within(list).getByRole('option', { name: 'Paris' })).toBeOnTheScreen();
  expect(within(list).getByRole('option', { name: 'Rome' })).toBeOnTheScreen();
  const panel = list.parent;
  if (!panel) throw new Error('Missing docked panel');
  expect(styles(panel).boxShadow).toEqual(
    expect.arrayContaining([expect.objectContaining({ blurRadius: expect.any(Number) })]),
  );
  expect(styles(panel).borderColor).toBe('#000000a3');
});

it('S25 S30 grows the single line editor for large text and preserves its typed value', async () => {
  await renderThemed(<KiSearch mode="docked" placeholder="Search Kimen" />, {
    groups,
    tokens: { 'ki-search-input-size': 32, 'ki-search-input-line-height': 48 },
  });
  const editor = screen.getByRole('searchbox');
  expect(styles(editor).minHeight).toBeGreaterThan(48);
  await fireEvent.changeText(editor, 'Kimen');
  expect(editor).toHaveDisplayValue('Kimen');
});

it('S11 paints the recent heading as smaller supporting text', async () => {
  await renderThemed(
    <KiSearch mode="docked" open>
      <KiSearchSuggestion recent>Paris</KiSearchSuggestion>
    </KiSearch>,
    { groups },
  );
  const heading = styles(screen.getByText('Recent searches'));
  const label = styles(screen.getByText('Paris'));
  expect(Number(heading.fontSize)).toBeLessThan(Number(label.fontSize));
  expect(heading.color).not.toBe(label.color);
  expect(heading.paddingTop).toBeGreaterThan(0);
});

it('S24 projects the docked panel shadow to Android 24 elevation', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  jest.spyOn(Platform, 'Version', 'get').mockReturnValue(24);
  await renderThemed(
    <KiSearch mode="docked" open>
      {suggestions}
    </KiSearch>,
    { groups },
  );
  const panel = screen.getByLabelText('Suggestions').parent;
  if (!panel) throw new Error('Missing docked panel');
  expect(Number(styles(panel).elevation)).toBeGreaterThan(0);
  expect(styles(panel).boxShadow).toBeUndefined();
});
