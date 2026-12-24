// @native:ki-pagination
// @spec:100-ki-pagination
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, jest } from '@jest/globals';
import { KiButton } from '@kimen/react-native/ki-button';
import { KiButtonGroup } from '@kimen/react-native/ki-button-group';
import { KiLink } from '@kimen/react-native/ki-link';
import { KiPagination } from '@kimen/react-native/ki-pagination';
import { usePaginationSlotPresence } from '@kimen/react-native/ki-pagination';
import { tokens as link } from '@kimen/react-native/theme/onmars/ki-link';
import { tokens as pagination } from '@kimen/react-native/theme/onmars/ki-pagination';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { useLayoutEffect, useState } from 'react';
import {
  AccessibilityInfo,
  Dimensions,
  I18nManager,
  Linking,
  Pressable,
  Text,
  View,
} from 'react-native';
import { dataView, renderData } from './data-support.js';
import { announce, first, hosts, state, styles } from './support.js';
import { nativeThemeNames, themeGroups, themeSelector } from './theme-support.js';
import { fabricChildListReads } from './timeline-host-mock.js';

import type * as MockNativeHost from './timeline-host-mock.js';

jest.mock('react-native/Libraries/Components/View/View', () => ({
  __esModule: true,
  default: jest
    .requireActual<typeof MockNativeHost>('./timeline-host-mock.js')
    .mockFabricHost('View'),
}));

type PageRequest = NonNullable<Parameters<typeof KiPagination>[0]['onKiPageChange']>;

const page = { page: 5, pages: 12, label: 'Search results pages' };
const groups = [pagination];
const findPage = (number: number) => screen.getByRole('button', { name: `Page ${String(number)}` });
const next = () => screen.getByRole('button', { name: 'Next page' });
const previous = () => screen.getByRole('button', { name: 'Previous page' });
const nav = () => first(hosts('View').filter(({ props }) => props.role === 'navigation'));
const layout = (width: number) =>
  fireEvent(nav(), 'layout', { nativeEvent: { layout: { width } } });

it('S1 S7 shows an ordered window, names the navigation and marks the current page', async () => {
  await renderData(<KiPagination {...page} />, groups);
  await layout(480);
  expect(nav().props.accessibilityLabel).toBe('Search results pages');
  expect(screen.getAllByRole('button')).toEqual([
    previous(),
    findPage(1),
    findPage(4),
    findPage(5),
    findPage(6),
    findPage(12),
    next(),
  ]);
  expect(state(findPage(5)).selected).toBe(true);
  expect(screen.getAllByText('…', { includeHiddenElements: true })).toHaveLength(2);
  expect(screen.queryByText('…')).toBeNull();
});

it('S2 S6 requests with a single activation and keeps the selected page host-owned', async () => {
  const request = jest.fn<PageRequest>();
  const view = await renderData(<KiPagination {...page} onKiPageChange={request} />, groups);
  await layout(480);
  await fireEvent(findPage(6), 'focus');
  expect(request).not.toHaveBeenCalled();
  await fireEvent(findPage(6), 'accessibilityTap');
  expect(request).toHaveBeenCalledTimes(1);
  expect(request).toHaveBeenCalledWith({ page: 6 });
  expect(state(findPage(5)).selected).toBe(true);
  await view.rerender(
    dataView(<KiPagination {...page} page={6} onKiPageChange={request} />, groups),
  );
  expect(state(findPage(6)).selected).toBe(true);
  expect(request).toHaveBeenCalledTimes(1);
});

it('S3 S4 uses the compact stepper below the layout boundary and disables out-of-range actions', async () => {
  const view = await renderData(<KiPagination {...page} page={1} />, groups);
  await layout(480);
  expect(findPage(1)).toBeOnTheScreen();
  expect(state(previous()).disabled).toBe(true);
  await layout(479);
  expect(screen.queryByRole('button', { name: 'Page 1' })).toBeNull();
  expect(screen.getByText('Page 1 of 12')).toBeOnTheScreen();
  expect(state(previous()).disabled).toBe(true);
  await view.rerender(dataView(<KiPagination {...page} page={12} />, groups));
  expect(state(next()).disabled).toBe(true);
});

it('S5 routes an approved page link after the request and honors synchronous veto', async () => {
  const route = jest.fn();
  const trace: string[] = [];
  route.mockImplementation((destination) => trace.push(String(destination)));
  const request = jest
    .fn<NonNullable<Parameters<typeof KiPagination>[0]['onKiPageChange']>>()
    .mockImplementationOnce(() => {
      trace.push('veto');
      return false;
    })
    .mockImplementationOnce(({ page }) => {
      trace.push(`page ${String(page)}`);
    });
  const options = { onNavigate: route };
  const view = await renderData(
    <KiPagination {...page} hrefTemplate="?page={page}" onKiPageChange={request} />,
    groups,
    options,
  );
  await layout(480);
  await fireEvent.press(screen.getByRole('link', { name: 'Page 6' }));
  expect(route).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('link', { name: 'Next page' }));
  expect(trace).toEqual(['veto', 'page 6', '?page=6']);
  const linking = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  await view.rerender(
    dataView(
      <KiPagination {...page} hrefTemplate="https://example.test/items?page={page}" />,
      groups,
      options,
    ),
  );
  await fireEvent.press(screen.getByRole('link', { name: 'Next page' }));
  expect(linking).toHaveBeenCalledWith('https://example.test/items?page=6');
  await view.rerender(
    dataView(
      <KiPagination {...page} hrefTemplate="https://{page}.example.test/items" />,
      groups,
      options,
    ),
  );
  expect(next()).toBeOnTheScreen();
  await fireEvent.press(next());
  expect(linking).toHaveBeenCalledTimes(1);
});

it('S8 announces the completed count and removes the loading button on the same instance', async () => {
  const load = jest.fn();
  const spoken = announce();
  const focus = jest
    .spyOn(AccessibilityInfo, 'sendAccessibilityEvent')
    .mockImplementation(() => undefined);
  const view = await renderData(
    <KiPagination variant="load-more" shown={20} total={40} onKiLoadMore={load} />,
    groups,
  );
  const control = () => screen.getByRole('button', { name: 'Load more' });
  const wrapper = control().parent;
  if (!wrapper) throw new Error('Expected the centered action wrapper');
  expect(styles(wrapper).alignSelf).toBe('center');
  expect(spoken).not.toHaveBeenCalled();
  await fireEvent.press(control());
  expect(load).toHaveBeenCalledTimes(1);
  await view.rerender(
    dataView(
      <KiPagination variant="load-more" shown={40} total={40} onKiLoadMore={load} />,
      groups,
    ),
  );
  expect(screen.getByText('Showing 40 of 40 results')).toBeOnTheScreen();
  expect(spoken).toHaveBeenCalledWith('Showing 40 of 40 results', { queue: true });
  expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeOnTheScreen();
  expect(focus).toHaveBeenCalledWith(expect.anything(), 'focus');
});

it('S9 S10 S14 S22 uses current-page ink, consistent action treatment and scaled targets', async () => {
  const size = Dimensions.get('window');
  jest.spyOn(Dimensions, 'get').mockReturnValue({ ...size, fontScale: 2 });
  await renderData(<KiPagination {...page} />, groups, {
    density: 'touch',
    tokens: { 'ki-pagination-current-bg': '#674421' },
  });
  await layout(480);
  for (const control of screen.getAllByRole('button')) {
    expect(styles(control)).toMatchObject({ minWidth: 44, minHeight: 44 });
  }
  expect(hosts('View').map(styles)).toContainEqual(
    expect.objectContaining({ backgroundColor: '#674421' }),
  );
  expect(styles(next()).backgroundColor).toBe(styles(findPage(6)).backgroundColor);
  expect(styles(first(next().queryAll((node) => node.type.startsWith('View')))).minHeight).toBe(
    styles(first(findPage(6).queryAll((node) => node.type.startsWith('View')))).minHeight,
  );
});

it('S13 S15 mirrors consistently sized direction glyphs while preserving the previous-page request', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  const request = jest.fn<PageRequest>();
  await renderData(<KiPagination {...page} onKiPageChange={request} />, groups);
  for (const width of [400, 480]) {
    await layout(width);
    const arrows = hosts('RNSVGSvgView');
    expect(arrows.map(({ props }) => props.bbWidth)).toEqual([20, 20]);
    expect(hosts('RNSVGPath').map(({ props }) => props.d)).toEqual([
      'm9 18 6-6-6-6',
      'm15 18-6-6 6-6',
    ]);
    await fireEvent.press(previous());
  }
  expect(request.mock.calls).toEqual([[{ page: 4 }], [{ page: 4 }]]);
});

it('S16 S17 S18 S19 renders authored actions in reading order with their own routing, state and theme', async () => {
  const route = jest.fn();
  const generated = jest.fn<PageRequest>();
  await renderData(
    <KiPagination
      {...page}
      previous={<KiButton href="/previous">Previous</KiButton>}
      next={<KiButton href="/next">Next</KiButton>}
      onKiPageChange={generated}
    >
      <KiButton href="/current" current>
        Current
      </KiButton>
    </KiPagination>,
    groups,
    { onNavigate: route, scheme: 'dark' },
  );
  expect(screen.getAllByRole('link')).toEqual([
    screen.getByRole('link', { name: 'Previous' }),
    screen.getByRole('link', { name: 'Current' }),
    screen.getByRole('link', { name: 'Next' }),
  ]);
  expect(state(screen.getByRole('link', { name: 'Current' })).selected).toBe(true);
  expect(screen.queryByRole('button')).toBeNull();
  await fireEvent.press(screen.getByRole('link', { name: 'Next' }));
  expect(route).toHaveBeenCalledWith('/next');
  expect(generated).not.toHaveBeenCalled();
});

it('S16 S18 replaces generated controls with a childless authored action', async () => {
  const activate = jest.fn();
  function MoreResults() {
    return (
      <Pressable
        role="button"
        accessibilityLabel="More results"
        onPress={activate}
        style={{ width: 44, height: 44 }}
      />
    );
  }
  const viewOf = (shown: boolean) => (
    <KiPagination {...page} next={shown ? <MoreResults /> : null} />
  );
  const view = await renderData(viewOf(true), groups);
  await fireEvent.press(screen.getByRole('button', { name: 'More results' }));
  expect(activate).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole('button', { name: 'Next page' })).toBeNull();

  await view.rerender(dataView(viewOf(false), groups));
  expect(next()).toBeOnTheScreen();
  await view.rerender(dataView(viewOf(true), groups));
  expect(screen.getAllByRole('button')).toEqual([
    screen.getByRole('button', { name: 'More results' }),
  ]);
});

it('S21 uses a mounted slot report without overriding other authored slots', async () => {
  function Presence({ shown }: { shown: boolean }) {
    usePaginationSlotPresence(shown);
    return null;
  }
  function Authored({ shown, report }: { shown: boolean; report: boolean }) {
    return (
      <>
        {report && <Presence shown={shown} />}
        <Pressable
          role="button"
          onPress={jest.fn()}
          style={{ position: 'absolute', display: shown || !report ? 'flex' : 'none' }}
        >
          <Text>Next results</Text>
        </Pressable>
      </>
    );
  }
  const viewOf = (shown: boolean, other = false, report = true) => (
    <KiPagination
      {...page}
      previous={other && <KiButton href="?page=4">Previous results</KiButton>}
      next={<Authored shown={shown} report={report} />}
    />
  );
  const view = await renderData(viewOf(true), groups);
  expect(screen.getByRole('button', { name: 'Next results' })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Next page' })).toBeNull();

  await view.rerender(dataView(viewOf(false), groups));
  expect(screen.queryByRole('button', { name: 'Next results' })).toBeNull();
  expect(next()).toBeOnTheScreen();

  await view.rerender(dataView(viewOf(false, true), groups));
  expect(screen.getByRole('link', { name: 'Previous results' })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Next page' })).toBeNull();

  await view.rerender(dataView(viewOf(true), groups));
  expect(screen.getByRole('button', { name: 'Next results' })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Next page' })).toBeNull();

  await view.rerender(dataView(viewOf(false), groups));
  expect(next()).toBeOnTheScreen();
  await view.rerender(dataView(viewOf(false, false, false), groups));
  expect(screen.getByRole('button', { name: 'Next results' })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Next page' })).toBeNull();
});

it('S21 hides only the child that opts out among siblings in the same slot', async () => {
  function CustomAction({ present }: { present: boolean }) {
    usePaginationSlotPresence(present);
    return <KiButton href="?page=7">More results</KiButton>;
  }
  const viewOf = (present: boolean, sibling: boolean) => (
    <KiPagination {...page}>
      <CustomAction present={present} />
      {sibling && <KiLink href="?page=6">Next results</KiLink>}
    </KiPagination>
  );
  const view = await renderData(viewOf(false, true), [...groups, link]);
  expect(screen.getByRole('link', { name: 'Next results' })).toBeOnTheScreen();
  expect(screen.queryByRole('link', { name: 'More results' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Next page' })).toBeNull();

  await view.rerender(dataView(viewOf(true, true), [...groups, link]));
  expect(screen.getByRole('link', { name: 'More results' })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Next page' })).toBeNull();

  await view.rerender(dataView(viewOf(false, false), [...groups, link]));
  expect(screen.queryByRole('link')).toBeNull();
  expect(next()).toBeOnTheScreen();

  await view.rerender(dataView(viewOf(true, false), [...groups, link]));
  expect(screen.getByRole('link', { name: 'More results' })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Next page' })).toBeNull();
});

it('S16 S18 S21 restores generated actions as nested fragments lose their last action', async () => {
  const viewOf = (shown: boolean) => (
    <KiPagination
      {...page}
      next={
        <>
          <>
            {['', null, false, undefined]}
            {shown && <KiLink href="?page=6">Next results</KiLink>}
          </>
        </>
      }
    />
  );
  const view = await renderData(viewOf(false), [...groups, link]);
  expect(next()).toBeOnTheScreen();
  await view.rerender(dataView(viewOf(true), [...groups, link]));
  expect(screen.getByRole('link', { name: 'Next results' })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Next page' })).toBeNull();
  await view.rerender(dataView(viewOf(false), [...groups, link]));
  expect(next()).toBeOnTheScreen();
});

it('S1 S16 keeps generated actions when the author leaves slots empty', async () => {
  const view = await renderData(<KiPagination {...page} />, groups);
  await layout(480);
  for (const empty of [null, false, undefined, [], [null, false, '']]) {
    await view.rerender(
      dataView(
        <KiPagination {...page} previous={empty} next={empty}>
          {empty}
        </KiPagination>,
        groups,
      ),
    );
    expect(findPage(6)).toBeOnTheScreen();
  }
});

it('S19 matches resting and pressed paint for authored and generated actions in every theme', async () => {
  const tones = { 'ki-pagination-item-bg': '#223344', 'ki-pagination-item-fg': '#778899' };
  const pagePaint = (control: ReturnType<typeof screen.getByRole>, text: string) => ({
    background: styles(first(control.queryAll((node) => node.type.startsWith('View'))))
      .backgroundColor,
    ink: styles(screen.getByText(text)).color,
  });
  for (const name of nativeThemeNames) {
    const groups = themeGroups(name, 'ki-pagination');
    const options = { theme: themeSelector(name), tokens: tones };
    const view = await renderData(<KiPagination {...page} />, groups, options);
    await layout(480);
    const generated = pagePaint(findPage(6), '6');
    expect(generated).toEqual({ background: '#223344', ink: '#778899' });
    await fireEvent(findPage(6), 'pressIn');
    const pressed = pagePaint(findPage(6), '6');
    expect(pressed).not.toEqual(generated);
    await view.rerender(
      dataView(
        <KiPagination {...page}>
          <KiButton href="?page=6" variant="quaternary">
            Page 6
          </KiButton>
        </KiPagination>,
        groups,
        options,
      ),
    );
    const authored = () => screen.getByRole('link', { name: 'Page 6' });
    expect(pagePaint(authored(), 'Page 6')).toEqual(generated);
    await fireEvent(authored(), 'pressIn');
    expect(pagePaint(authored(), 'Page 6')).toEqual(pressed);
    await view.unmount();
  }
});

it('S16 S21 lets an authored slot that renders null report absence', async () => {
  function Authored({ show }: { show: boolean }) {
    usePaginationSlotPresence(show);
    return show ? <KiButton href="?page=6">Authored next</KiButton> : null;
  }
  const view = await renderData(
    <KiPagination {...page}>
      <Authored show />
    </KiPagination>,
    groups,
  );
  expect(screen.getByRole('link', { name: 'Authored next' })).toBeOnTheScreen();
  await view.rerender(
    dataView(
      <KiPagination {...page}>
        <Authored show={false} />
      </KiPagination>,
      groups,
    ),
  );
  expect(screen.queryByRole('link')).toBeNull();
  expect(next()).toBeOnTheScreen();
  const conditionalSlot = (show: boolean) => (
    <KiPagination {...page}>{show && <Authored show />}</KiPagination>
  );
  await view.rerender(dataView(conditionalSlot(false), groups));
  await layout(480);
  expect(findPage(6)).toBeOnTheScreen();
});

it('S16 reserves an authored slot even when its element renders null', async () => {
  function Authored() {
    return null;
  }
  const view = await renderData(<KiPagination {...page} next={<Authored />} />, groups);
  expect(screen.queryByRole('button', { name: 'Next page' })).toBeNull();
  await view.rerender(dataView(<KiPagination {...page} next={null} />, groups));
  expect(next()).toBeOnTheScreen();
});

it.each(
  nativeThemeNames.flatMap((name) =>
    (['light', 'dark'] as const).map((scheme) => ({ name, scheme })),
  ),
)(
  'S19 paints authored current links like the generated current link in $name $scheme',
  async ({ name, scheme }) => {
    const theme = themeSelector(name);
    const groups = themeGroups(name, 'ki-pagination', 'ki-button-group');
    function AuthoredCurrent() {
      return (
        <KiButton href="?page=5" current variant="quaternary">
          Authored current
        </KiButton>
      );
    }
    const selectedTokens = first(groups).select({ scheme });
    const colors = {
      backgroundColor: selectedTokens['ki-pagination-current-bg'],
      color: selectedTokens['ki-pagination-current-fg'],
    };
    const options = { theme, scheme };
    const view = await renderData(
      <KiPagination {...page} hrefTemplate="?page={page}" />,
      groups,
      options,
    );
    await layout(480);
    const check = (name: string, text: string) => {
      const button = screen.getByRole('link', { name });
      expect(state(button).selected).toBe(true);
      expect(
        styles(first(button.queryAll((node) => node.type.startsWith('View')))).backgroundColor,
      ).toBe(colors.backgroundColor);
      expect(styles(screen.getByText(text)).color).toBe(colors.color);
    };
    check('Page 5', '5');
    await view.rerender(
      dataView(
        <KiPagination {...page}>
          <AuthoredCurrent />
        </KiPagination>,
        groups,
        options,
      ),
    );
    check('Authored current', 'Authored current');
    await view.rerender(
      dataView(
        <KiPagination {...page}>
          <KiButtonGroup label="Pages">
            <KiButton href="?page=5" current variant="quaternary">
              Grouped current
            </KiButton>
          </KiButtonGroup>
        </KiPagination>,
        groups,
        options,
      ),
    );
    check('Grouped current', 'Grouped current');
  },
);

it('S19 keeps pagination paint tokens and flags out of shared controls', () => {
  for (const name of ['control.tsx', 'theme-context.ts']) {
    const source = readFileSync(join(__dirname, `../src/${name}`), 'utf8');
    expect(source).not.toMatch(/ki-pagination|paginationPaint/u);
  }
});

it('S21 restores generated actions when the author clears and restores a slot', async () => {
  const request = jest.fn<PageRequest>();
  const viewOf = (shown: boolean) => (
    <KiPagination
      {...page}
      next={shown ? <KiButton href="?page=6">Next results</KiButton> : null}
      onKiPageChange={request}
    />
  );
  const view = await renderData(viewOf(true), groups);
  expect(screen.getByRole('link', { name: 'Next results' })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Next page' })).toBeNull();

  await view.rerender(dataView(viewOf(false), groups));
  expect(previous()).toBeOnTheScreen();
  await fireEvent.press(next());
  expect(request).toHaveBeenCalledWith({ page: 6 });

  await view.rerender(dataView(viewOf(true), groups));
  expect(screen.getByRole('link', { name: 'Next results' })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Next page' })).toBeNull();
});

it('S16 renders authored controls without reading the committed host tree', async () => {
  jest.useFakeTimers();
  try {
    const reads = fabricChildListReads();
    await renderData(
      <KiPagination {...page} next={<KiButton href="?page=6">Next results</KiButton>} />,
      groups,
    );
    expect(screen.getByRole('link', { name: 'Next results' })).toBeOnTheScreen();
    await layout(480);
    await act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(fabricChildListReads()).toBe(reads);
  } finally {
    jest.useRealTimers();
  }
});

it.each([KiButton, KiLink])(
  'S16 S21 tracks an out-of-flow %p at unchanged layout',
  async (Action) => {
    jest.useFakeTimers();
    let setVisible: (next: boolean) => void = () => {
      throw new Error('Expected the authored slot to mount');
    };
    function Authored() {
      const [visible, setShown] = useState(false);
      usePaginationSlotPresence(visible);
      useLayoutEffect(() => {
        setVisible = setShown;
      }, []);
      return visible ? (
        <View style={{ position: 'absolute', top: 0, start: 0 }}>
          <Action href="?page=6">Next results</Action>
        </View>
      ) : null;
    }

    try {
      await renderData(<KiPagination {...page} next={<Authored />} />, [...groups, link]);
      expect(next()).toBeOnTheScreen();

      await act(() => {
        setVisible(true);
      });
      expect(screen.getByRole('link', { name: 'Next results' })).toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: 'Next page' })).toBeNull();

      await act(() => {
        setVisible(false);
      });
      expect(next()).toBeOnTheScreen();
      expect(screen.queryByRole('link', { name: 'Next results' })).toBeNull();
    } finally {
      jest.useRealTimers();
    }
  },
);

it('S16 S18 S21 exposes an independently rendered native action at a fixed frame', async () => {
  let setVisible: (next: boolean) => void = () => {
    throw new Error('Expected the authored slot to mount');
  };
  const request = jest.fn();
  function Authored() {
    const [visible, setShown] = useState(false);
    usePaginationSlotPresence(visible);
    useLayoutEffect(() => {
      setVisible = setShown;
    }, []);
    return visible ? (
      <Pressable role="button" onPress={request} style={{ position: 'absolute' }}>
        <Text>Next results</Text>
      </Pressable>
    ) : null;
  }

  await renderData(<KiPagination {...page} next={<Authored />} />, groups);
  expect(next()).toBeOnTheScreen();
  await act(() => {
    setVisible(true);
  });
  await fireEvent.press(screen.getByRole('button', { name: 'Next results' }));
  expect(request).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole('button', { name: 'Next page' })).toBeNull();
  await act(() => {
    setVisible(false);
  });
  expect(next()).toBeOnTheScreen();
});

it('S16 S21 restores generated actions while the authored layout wrapper remains mounted', async () => {
  let setVisible: (next: boolean) => void = () => {
    throw new Error('Expected the authored slot to mount');
  };
  function Authored() {
    const [visible, setShown] = useState(true);
    usePaginationSlotPresence(visible);
    useLayoutEffect(() => {
      setVisible = setShown;
    }, []);
    return (
      <View testID="retained-wrapper">
        <View>{visible && <KiLink href="?page=6">Next results</KiLink>}</View>
      </View>
    );
  }

  await renderData(<KiPagination {...page} next={<Authored />} />, [...groups, link]);
  expect(screen.getByRole('link', { name: 'Next results' })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Next page' })).toBeNull();
  await act(() => {
    setVisible(false);
  });
  expect(screen.queryByTestId('retained-wrapper')).toBeNull();
  expect(screen.getByTestId('retained-wrapper', { includeHiddenElements: true })).toBeOnTheScreen();
  expect(next()).toBeOnTheScreen();
  await act(() => {
    setVisible(true);
  });
  expect(screen.getByRole('link', { name: 'Next results' })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Next page' })).toBeNull();
});

it('S23 counts a single result in the singular and keeps a custom count', async () => {
  const more = (statusLabel?: string) =>
    dataView(
      <KiPagination
        variant="load-more"
        shown={1}
        total={1}
        {...(statusLabel === undefined ? {} : { statusLabel })}
      />,
      groups,
    );
  const view = await renderData(<KiPagination variant="load-more" shown={1} total={1} />, groups);
  expect(screen.getByText('Showing 1 of 1 result')).toBeOnTheScreen();
  await view.rerender(more('{shown}/{total}'));
  expect(screen.getByText('1/1')).toBeOnTheScreen();
});
