// @native:ki-timeline
// @spec:114-ki-timeline
import { afterEach, beforeEach, expect, it, jest } from '@jest/globals';
import { KiTimeline } from '@kimen/react-native/ki-timeline';
import { KiTimelineItem } from '@kimen/react-native/ki-timeline-item';
import { tokens as timeline } from '@kimen/react-native/theme/onmars/ki-timeline';
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import {
  Activity,
  Children,
  createElement,
  Fragment,
  StrictMode,
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { ReactElement, ReactNode, ReactPortal, RefCallback } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { createRoot } from 'test-renderer';
import type { TextInstance, ViewInstance } from 'react-native';
import { dataView, renderData } from './data-support.js';
import { announce, first, hosts, state, styles } from './support.js';
import type * as MockNativeHost from './timeline-host-mock.js';

jest.mock('react-native/Libraries/Text/Text', () => ({
  __esModule: true,
  default: jest
    .requireActual<typeof MockNativeHost>('./timeline-host-mock.js')
    .mockFabricHost('Text'),
}));
jest.mock('react-native/Libraries/Components/View/View', () => ({
  __esModule: true,
  default: jest
    .requireActual<typeof MockNativeHost>('./timeline-host-mock.js')
    .mockFabricHost('View'),
}));

jest.mock('react-native/react-private-interface', () => {
  const native = jest.requireActual<object>('react-native/react-private-interface');
  return Object.create(native, {
    fabricUIManager: { value: { registerEventHandler: () => undefined } },
  });
});

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

function feed(order?: 'oldest-first', reverse = false) {
  const events = [
    <KiTimelineItem key="review" datetime="2026-11-18">
      Review
    </KiTimelineItem>,
    <KiTimelineItem key="undated">Undated</KiTimelineItem>,
    <KiTimelineItem key="deploy" datetime="2026-11-19">
      Deploy
    </KiTimelineItem>,
    <KiTimelineItem key="ship" datetime="2026-11-19">
      Ship
    </KiTimelineItem>,
  ];
  return (
    <KiTimeline label="Activity" {...(order ? { order } : {})}>
      {reverse ? events.reverse() : events}
    </KiTimeline>
  );
}

function rows() {
  return screen.getAllByText(/^(Review|Undated|Deploy|Ship)$/u).map((text) => text.children[0]);
}

it('S1 S2 sorts dated rows and retains source order for ties and undated rows', async () => {
  const spoken = announce();
  const view = await renderData(feed(), [timeline]);
  expect(rows()).toEqual(['Deploy', 'Ship', 'Review', 'Undated']);
  await view.rerender(dataView(feed('oldest-first'), [timeline]));
  expect(rows()).toEqual(['Review', 'Deploy', 'Ship', 'Undated']);
  await view.rerender(dataView(feed('oldest-first', true), [timeline]));
  expect(rows()).toEqual(['Review', 'Ship', 'Deploy', 'Undated']);
  await advanceWindow();
  expect(spoken).not.toHaveBeenCalled();
});

it('S1 S2 keeps a disclosure with its dated row when chronology changes across transparent groups', async () => {
  const grouped = (order: 'newest-first' | 'oldest-first') => (
    <KiTimeline order={order}>
      <Fragment key="first group">
        <KiTimelineItem
          datetime="2026-11-18"
          details="Review details"
          detailsLabel="Open review details"
        >
          Review
        </KiTimelineItem>
        <KiTimelineItem>Undated</KiTimelineItem>
      </Fragment>
      <Fragment key="second group">
        <KiTimelineItem datetime="2026-11-19">Deploy</KiTimelineItem>
        <KiTimelineItem datetime="2026-11-19">Ship</KiTimelineItem>
      </Fragment>
    </KiTimeline>
  );
  const view = await renderData(grouped('newest-first'), [timeline]);
  expect(rows()).toEqual(['Deploy', 'Ship', 'Review', 'Undated']);
  await fireEvent.press(screen.getByRole('button', { name: 'Open review details' }));
  await view.rerender(dataView(grouped('oldest-first'), [timeline]));
  expect(rows()).toEqual(['Review', 'Deploy', 'Ship', 'Undated']);
  expect(screen.getByText('Review details')).toBeOnTheScreen();
});

it('S7 keeps an unkeyed disclosure when the single row becomes an array', async () => {
  const spoken = announce();
  const original = item('Original');
  const feed = (add: boolean) => (
    <KiTimeline>{add ? [item('Arrival'), original] : original}</KiTimeline>
  );
  const view = await renderData(feed(false), [timeline]);
  await fireEvent.press(screen.getByRole('button', { name: 'Original' }));
  await view.rerender(dataView(feed(true), [timeline]));
  await advanceWindow();
  expect(screen.getByText('Original details')).toBeOnTheScreen();
  expect(spoken.mock.calls).toEqual([['Arrival', { queue: true }]]);
});

it.each([false, true])(
  'S7 keeps a keyed row mounted when its fragment grows (sibling %s)',
  async (sibling) => {
    const spoken = announce();
    const review = item('Review', 'review');
    const arrival = item('Arrival', 'arrival');
    const feed = (add: boolean) => {
      const group = <Fragment key="activity">{add ? [arrival, review] : review}</Fragment>;
      return <KiTimeline>{sibling ? [group, item('Other', 'other')] : group}</KiTimeline>;
    };
    const view = await renderData(feed(false), [timeline]);
    await fireEvent.press(screen.getByRole('button', { name: 'Review' }));
    await view.rerender(dataView(feed(true), [timeline]));
    await advanceWindow();
    expect(screen.getByText('Review details')).toBeOnTheScreen();
    expect(spoken.mock.calls).toEqual([['Arrival', { queue: true }]]);
  },
);

it('S6 S7 keeps a named list and announces incoming rows together', async () => {
  const spoken = announce();
  const failure = (
    <KiTimelineItem key="failure" tone="danger">
      Deploy to preview failed
    </KiTimelineItem>
  );
  const view = await renderData(<KiTimeline label="Activity">{failure}</KiTimeline>, [timeline]);
  expect(
    first(hosts('View').filter(({ props }) => props.accessibilityRole === 'list')).props
      .accessibilityLabel,
  ).toBe('Activity');
  expect(screen.getByText('Deploy to preview failed')).toBeOnTheScreen();
  await advanceWindow();
  expect(spoken).not.toHaveBeenCalled();
  await view.rerender(
    dataView(
      <KiTimeline label="Activity">
        {failure}
        <KiTimelineItem key="retry">Retry requested</KiTimelineItem>
        <KiTimelineItem key="success">Preview deployed</KiTimelineItem>
      </KiTimeline>,
      [timeline],
    ),
  );
  await advanceWindow();
  expect(spoken).toHaveBeenCalledTimes(1);
  expect(spoken).toHaveBeenCalledWith('Retry requested\nPreview deployed', { queue: true });
});

function timelineRow(title: string) {
  return first(
    hosts('View').filter(
      (node) => node.props.role === 'listitem' && within(node).queryByText(title),
    ),
  );
}

function hasConnector(title: string) {
  return (
    timelineRow(title).queryAll((node) => styles(node).borderStartWidth !== undefined).length > 0
  );
}

async function measureRows(titles: string[]) {
  for (const [index, title] of titles.entries()) {
    await fireEvent(timelineRow(title), 'layout', { nativeEvent: { layout: { y: index * 64 } } });
  }
}

it('S9 moves the last connector after keyed reorder and connects an inserted middle row', async () => {
  const feed = (titles: string[]) => (
    <KiTimeline>
      {titles.map((title) => (
        <KiTimelineItem key={title}>{title}</KiTimelineItem>
      ))}
    </KiTimeline>
  );
  const view = await renderData(feed(['First', 'Second']), [timeline]);
  await measureRows(['First', 'Second']);
  expect(['First', 'Second'].map(hasConnector)).toEqual([true, false]);
  await view.rerender(dataView(feed(['Second', 'First']), [timeline]));
  await measureRows(['Second', 'First']);
  expect(['Second', 'First'].map(hasConnector)).toEqual([true, false]);
  await view.rerender(dataView(feed(['Second', 'Middle', 'First']), [timeline]));
  await measureRows(['Second', 'Middle', 'First']);
  expect(['Second', 'Middle', 'First'].map(hasConnector)).toEqual([true, true, false]);
});

it('S9 connects the rows in measured order when a higher row mounts later', async () => {
  const spoken = announce();
  let resolve!: (row: ReactElement) => void;
  const delayed = new Promise<ReactElement>((complete) => {
    resolve = complete;
  });
  await renderData(
    <KiTimeline>
      <Suspense fallback={<Text>Waiting</Text>}>{delayed}</Suspense>
      <KiTimelineItem>Second</KiTimelineItem>
    </KiTimeline>,
    [timeline],
  );
  await advanceWindow();
  expect(spoken).not.toHaveBeenCalled();
  await act(async () => {
    resolve(<KiTimelineItem>First</KiTimelineItem>);
    await delayed;
  });
  await advanceWindow();
  expect(spoken).toHaveBeenCalledTimes(1);
  expect(spoken).toHaveBeenCalledWith('First', { queue: true });
  expect(hasConnector('First')).toBe(false);
  expect(hasConnector('Second')).toBe(true);
  await fireEvent(timelineRow('Second'), 'layout', { nativeEvent: { layout: { y: 64 } } });
  await fireEvent(timelineRow('First'), 'layout', { nativeEvent: { layout: { y: 0 } } });
  expect(hasConnector('First')).toBe(true);
  expect(hasConnector('Second')).toBe(false);
  await advanceWindow();
  expect(spoken).toHaveBeenCalledTimes(1);
});

function item(label: string, key?: string) {
  return (
    <KiTimelineItem key={key} details={`${label} details`} detailsLabel={label}>
      {label}
    </KiTimelineItem>
  );
}

const compositions: [string, (rows: ReactElement[]) => ReactNode][] = [
  ['direct children', (rows) => rows],
  [
    'single-child fragments',
    (rows) => rows.map((row) => <Fragment key={row.key ?? undefined}>{row}</Fragment>),
  ],
  ['one map', (rows) => Children.map(rows, (row) => [row])],
  [
    'two maps',
    (rows) =>
      Children.map(
        Children.map(rows, (row) => [row]),
        (row) => [[row]],
      ),
  ],
  ['toArray', (rows) => Children.toArray([rows])],
  ['toArray after a map', (rows) => Children.toArray(Children.map(rows, (row) => [row]))],
];

it.each(compositions)('S7 keeps identifiable rows stable through %s', async (_name, compose) => {
  for (const keyed of [true, false]) {
    const spoken = announce();
    const feed = (labels: string[]) => (
      <StrictMode>
        <KiTimeline>
          {compose(
            labels.map((label) =>
              item(label, keyed ? (label === 'A' ? 'issue/.0' : label) : undefined),
            ),
          )}
        </KiTimeline>
      </StrictMode>
    );
    const view = await renderData(feed(['A', 'B']), [timeline]);
    await advanceWindow();
    expect(spoken).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'A' }));
    await view.rerender(dataView(feed(['New', 'B', 'A']), [timeline]));
    await advanceWindow();
    expect(spoken).toHaveBeenCalledTimes(1);
    expect(spoken).toHaveBeenCalledWith('New', { queue: true });
    expect(screen.getByText('A details')).toBeOnTheScreen();
    expect(screen.queryByText('New details')).toBeNull();
    await view.unmount();
  }
});

it.each([true, false])(
  'S7 reconciles a replacement inside a fragment (keyed row %s)',
  async (keyed) => {
    const spoken = announce();
    for (const project of [false, true]) {
      const feed = (label: string, append: boolean) => {
        const fragments = [
          <Fragment key="fixed">{item(label, keyed ? label : undefined)}</Fragment>,
          ...(append
            ? [<Fragment key="added">{item('Added', keyed ? 'added' : undefined)}</Fragment>]
            : []),
        ];
        return (
          <KiTimeline>
            {project
              ? Children.map(
                  fragments,
                  (fragment: ReactElement<{ children: ReactNode }>) => fragment.props.children,
                )
              : fragments}
          </KiTimeline>
        );
      };
      const view = await renderData(feed('A', false), [timeline]);
      await fireEvent.press(screen.getByRole('button', { name: 'A' }));
      await view.rerender(dataView(feed('B', true), [timeline]));
      await advanceWindow();
      expect(spoken).toHaveBeenCalledTimes(1);
      expect(spoken).toHaveBeenCalledWith(keyed ? 'B\nAdded' : 'Added', { queue: true });
      expect(screen.queryByText('B details') !== null).toBe(!keyed);
      await view.unmount();
      spoken.mockClear();
    }
  },
);

it.each([true, false])(
  'S7 preserves React scope when mapped groups reuse a local key (keyed scope %s)',
  async (keyed) => {
    const spoken = announce();
    for (const project of [false, true]) {
      const feed = (labels: string[]) => {
        const groups = labels.map((label) => (
          <Fragment key={keyed ? label : undefined}>
            {Children.map([item(label, 'local')], (row) => [row])}
          </Fragment>
        ));
        return (
          <KiTimeline>
            {Children.map(groups, (group: ReactElement<{ children: ReactNode }>) =>
              project ? group.props.children : group,
            )}
          </KiTimeline>
        );
      };
      const view = await renderData(feed(['A', 'B']), [timeline]);
      await fireEvent.press(screen.getByRole('button', { name: 'A' }));
      await view.rerender(dataView(feed(['B', 'A', 'New']), [timeline]));
      await advanceWindow();
      expect(spoken).toHaveBeenCalledTimes(1);
      expect(spoken).toHaveBeenCalledWith('New', { queue: true });
      expect(screen.getByText(keyed ? 'A details' : 'B details')).toBeOnTheScreen();
      expect(screen.queryByText(keyed ? 'B details' : 'A details')).toBeNull();
      await view.unmount();
      spoken.mockClear();
    }
  },
);

it('S7 scopes identical authored keys to their own child arrays', async () => {
  const spoken = announce();
  const firstGroup = [
    <KiTimelineItem key="row" details="First details" detailsLabel="First">
      First event
    </KiTimelineItem>,
  ];
  const laterGroup = [
    <KiTimelineItem key="row" details="Second details" detailsLabel="Second">
      Second event
    </KiTimelineItem>,
  ];
  const feed = (includeSecond: boolean) => (
    <KiTimeline>{[firstGroup, includeSecond ? laterGroup : []]}</KiTimeline>
  );
  const view = await renderData(feed(false), [timeline]);
  await fireEvent.press(screen.getByRole('button', { name: 'First' }));
  await view.rerender(dataView(feed(true), [timeline]));
  await advanceWindow();
  expect(spoken).toHaveBeenCalledWith('Second event', { queue: true });
  expect(screen.getByText('First details')).toBeOnTheScreen();
  expect(screen.queryByText('Second details')).toBeNull();
});

function MountProbe({ children, mounted }: { children: string; mounted: (name: string) => void }) {
  const seen = useRef(false);
  useEffect(() => {
    if (seen.current) return;
    seen.current = true;
    mounted(children);
  }, [children, mounted]);
  return <Text>{children}</Text>;
}

function DetailsCounter({ name }: { name: string }) {
  const [count, setCount] = useState(0);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name} counter`}
      onPress={() => {
        setCount((value) => value + 1);
      }}
    >
      <Text>{`Count ${String(count)}`}</Text>
    </Pressable>
  );
}

function ReferenceRow({
  mounted,
  name = 'Reference',
}: {
  mounted: (name: string) => void;
  name?: string;
}) {
  const [expanded, setExpanded] = useState(false);
  return (
    <View>
      <MountProbe mounted={mounted}>{name}</MountProbe>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={name}
        accessibilityState={{ expanded }}
        onPress={() => {
          setExpanded(!expanded);
        }}
      >
        <Text>Reference details</Text>
      </Pressable>
      {expanded && <DetailsCounter name={name} />}
    </View>
  );
}

function pair(name: string, key?: string) {
  const nativeMounts = jest.fn<(name: string) => void>();
  const referenceMounts = jest.fn<(name: string) => void>();
  const referenceName = `Reference ${name}`;
  return {
    nativeMounts,
    referenceMounts,
    native: (
      <KiTimelineItem key={key} detailsLabel={name} details={<DetailsCounter name={name} />}>
        <MountProbe mounted={nativeMounts}>{name}</MountProbe>
      </KiTimelineItem>
    ),
    reference: <ReferenceRow key={key} mounted={referenceMounts} name={referenceName} />,
    async openAndIncrement() {
      for (const label of [name, referenceName]) {
        const disclosure = screen.getByRole('button', { name: label });
        if (!state(disclosure).expanded) await fireEvent.press(disclosure);
        await fireEvent.press(screen.getByRole('button', { name: `${label} counter` }));
      }
    },
    expectSameState() {
      const timelineState = state(screen.getByRole('button', { name }));
      const referenceState = state(screen.getByRole('button', { name: referenceName }));
      expect(timelineState.expanded).toBe(referenceState.expanded);
      const readCounter = (label: string) => {
        const counter = screen.queryByRole('button', { name: `${label} counter` });
        return counter ? within(counter).getByText(/^Count \d+$/u).children : undefined;
      };
      expect(readCounter(name)).toEqual(readCounter(referenceName));
      expect(nativeMounts).toHaveBeenCalledTimes(referenceMounts.mock.calls.length);
      expect(nativeMounts.mock.calls).toEqual(referenceMounts.mock.calls.map(() => [name]));
    },
  };
}

type Shape = (row: ReactElement) => ReactNode;

const shapes: [string, Shape, Shape][] = [
  ['row and unkeyed fragment', (row) => row, (row) => <>{row}</>],
  [
    'one and two unkeyed fragments',
    (row) => <>{row}</>,
    (row) => (
      <>
        <>{row}</>
      </>
    ),
  ],
  [
    'keyed and unkeyed fragments',
    (row) => <Fragment key="group">{row}</Fragment>,
    (row) => <>{row}</>,
  ],
  ['array and Children.map', (row) => [row], (row) => Children.map([row], (element) => [element])],
  ['array and Children.toArray', (row) => [row], (row) => Children.toArray([row])],
  [
    'one and two Children.map passes',
    (row) => Children.map([row], (element) => [element]),
    (row) =>
      Children.map(
        Children.map([row], (element) => [element]),
        (element) => [[element]],
      ),
  ],
  [
    'Children.map and Children.toArray after mapping',
    (row) => Children.map([row], (element) => [element]),
    (row) => Children.toArray(Children.map([row], (element) => [element])),
  ],
];

it.each(shapes)(
  'S7 keeps inferred row identity across normalization and preserves authored keys through %s',
  async (name, from, to) => {
    const spoken = announce();
    for (const key of ['row', undefined]) {
      const row = pair('A', key);
      const feed = (shape: Shape) => (
        <>
          <KiTimeline>{shape(row.native)}</KiTimeline>
          <View>{shape(row.reference)}</View>
        </>
      );
      const view = await renderData(feed(from), [timeline]);
      expect(row.nativeMounts).toHaveBeenCalledTimes(1);
      await advanceWindow();
      expect(spoken).not.toHaveBeenCalled();
      for (const shape of [to, from]) {
        await row.openAndIncrement();
        const mounted = row.referenceMounts.mock.calls.length;
        spoken.mockClear();
        await view.rerender(dataView(feed(shape), [timeline]));
        if (key !== undefined || !/array|map/iu.test(name)) {
          row.expectSameState();
        } else {
          expect(state(screen.getByRole('button', { name: 'A' })).expanded).toBe(true);
          expect(row.nativeMounts).toHaveBeenCalledTimes(1);
        }
        const arrivals =
          key !== undefined || !/array|map/iu.test(name)
            ? row.referenceMounts.mock.calls.length - mounted
            : 0;
        await advanceWindow();
        expect(spoken).toHaveBeenCalledTimes(arrivals);
        if (arrivals) expect(spoken).toHaveBeenCalledWith('A', { queue: true });
      }
      await view.unmount();
      spoken.mockClear();
    }
  },
);

it.each(['row', undefined])(
  'S7 follows a stable Promise under Suspense in both directions (key %s)',
  async (key) => {
    const spoken = announce();
    const row = pair('Deferred row', key);
    let resolveNative!: (element: ReactElement) => void;
    let resolveReference!: (element: ReactElement) => void;
    const nativePromise = new Promise<ReactElement>((resolve) => {
      resolveNative = resolve;
    });
    const referencePromise = new Promise<ReactElement>((resolve) => {
      resolveReference = resolve;
    });
    const feed = (defer: boolean) => (
      <>
        <KiTimeline>
          <Suspense fallback={<Text>Timeline waiting</Text>}>
            {defer ? nativePromise : row.native}
          </Suspense>
        </KiTimeline>
        <View>
          <Suspense fallback={<Text>Reference waiting</Text>}>
            {defer ? referencePromise : row.reference}
          </Suspense>
        </View>
      </>
    );
    const view = await renderData(feed(false), [timeline]);
    await row.openAndIncrement();
    expect(row.nativeMounts).toHaveBeenCalledTimes(1);
    await advanceWindow();
    expect(spoken).not.toHaveBeenCalled();
    await view.rerender(dataView(feed(true), [timeline]));
    await act(async () => {
      resolveNative(row.native);
      resolveReference(row.reference);
      await referencePromise;
    });
    row.expectSameState();
    expect(row.nativeMounts).toHaveBeenCalledTimes(1);
    await advanceWindow();
    expect(spoken).not.toHaveBeenCalled();
    await row.openAndIncrement();
    await view.rerender(dataView(feed(false), [timeline]));
    row.expectSameState();
    expect(row.nativeMounts).toHaveBeenCalledTimes(1);
    await advanceWindow();
    expect(spoken).not.toHaveBeenCalled();
  },
);

it.each(['row', undefined])(
  'S7 preserves a live row across Activity hide and reveal (key %s)',
  async (key) => {
    const spoken = announce();
    const initial = pair('Initial row', key === undefined ? undefined : 'initial');
    const added = pair('Added row', key);
    const feed = (mode: 'visible' | 'hidden', show: boolean) => (
      <Activity mode={mode}>
        <KiTimeline>
          {initial.native}
          {show && added.native}
        </KiTimeline>
        <View>
          {initial.reference}
          {show && added.reference}
        </View>
      </Activity>
    );
    const view = await renderData(feed('visible', false), [timeline]);
    await advanceWindow();
    expect(spoken).not.toHaveBeenCalled();
    await view.rerender(dataView(feed('visible', true), [timeline]));
    await advanceWindow();
    expect(spoken).toHaveBeenCalledTimes(1);
    expect(spoken).toHaveBeenCalledWith('Added row', { queue: true });
    await added.openAndIncrement();
    await view.rerender(dataView(feed('hidden', true), [timeline]));
    await view.rerender(dataView(feed('visible', true), [timeline]));
    added.expectSameState();
    expect(added.nativeMounts).toHaveBeenCalledTimes(1);
    await advanceWindow();
    expect(spoken).toHaveBeenCalledTimes(1);
    expect(spoken).toHaveBeenLastCalledWith('Added row', { queue: true });
    await view.rerender(dataView(feed('visible', false), [timeline]));
    await view.rerender(dataView(feed('visible', true), [timeline]));
    added.expectSameState();
    expect(added.nativeMounts).toHaveBeenCalledTimes(2);
    await advanceWindow();
    expect(spoken).toHaveBeenCalledTimes(2);
    expect(spoken).toHaveBeenLastCalledWith('Added row', { queue: true });
  },
);

function listHost(label?: string) {
  return first(
    hosts('View').filter(
      (node) => node.props.accessibilityRole === 'list' && node.props.accessibilityLabel === label,
    ),
  );
}

it.each([false, true])(
  'S7 keeps an initial suspended summary quiet (parent rerender %s)',
  async (rerender) => {
    const spoken = announce();
    let resolve!: (text: string) => void;
    const pending = new Promise<string>((complete) => {
      resolve = complete;
    });
    const feed = (label: string) => {
      const summary = (
        <Suspense fallback={<Text>Loading review</Text>}>
          <Text>{pending}</Text>
        </Suspense>
      );
      return (
        <>
          <KiTimeline label={label}>
            <KiTimelineItem>{summary}</KiTimelineItem>
          </KiTimeline>
          <View accessibilityRole="list" accessibilityLabel="Reference summary">
            {summary}
          </View>
        </>
      );
    };
    const view = await renderData(feed('Timeline summary'), [timeline]);
    const label = rerender ? 'Updated feed' : 'Timeline summary';
    if (rerender) await view.rerender(dataView(feed(label), [timeline]));
    expect(within(listHost('Reference summary')).getByText('Loading review')).toBeOnTheScreen();
    expect(within(listHost(label)).getByText('Loading review')).toBeOnTheScreen();
    await advanceWindow();
    expect(spoken).not.toHaveBeenCalled();
    await act(async () => {
      resolve('Review published');
      await pending;
    });
    expect(within(listHost('Reference summary')).getByText('Review published')).toBeOnTheScreen();
    expect(within(listHost(label)).getByText('Review published')).toBeOnTheScreen();
    expect(within(listHost(label)).queryByText('Loading review')).toBeNull();
    await view.rerender(dataView(feed('Final feed'), [timeline]));
    await advanceWindow();
    expect(spoken).not.toHaveBeenCalled();
  },
);

function RemoveDuringLayout({ remove }: { remove: () => void }) {
  useLayoutEffect(remove, [remove]);
  return null;
}

function LiveFeed({ incoming, keep }: { incoming: boolean; keep: boolean }) {
  const [removed, setRemoved] = useState(false);
  return (
    <KiTimeline>
      {incoming && !removed && (
        <>
          <KiTimelineItem>Transient row</KiTimelineItem>
          <RemoveDuringLayout
            remove={() => {
              setRemoved(true);
            }}
          />
        </>
      )}
      {incoming && keep && <KiTimelineItem>Kept row</KiTimelineItem>}
    </KiTimeline>
  );
}

it.each([false, true])(
  'S7 drops an unmounted arrival and preserves a StrictMode arrival (keep %s)',
  async (keep) => {
    const spoken = announce();
    const feed = (incoming: boolean) => (
      <StrictMode>{dataView(<LiveFeed incoming={incoming} keep={keep} />, [timeline])}</StrictMode>
    );
    const view = await render(feed(false));
    await view.rerender(feed(true));
    expect(screen.queryByText('Transient row')).toBeNull();
    if (keep) expect(screen.getByText('Kept row')).toBeOnTheScreen();
    await advanceWindow();
    expect(spoken.mock.calls).toEqual(keep ? [['Kept row', { queue: true }]] : []);
  },
);

function UpdatedSummary({ incoming }: { incoming: boolean }) {
  const [summary, setSummary] = useState('Draft');
  return (
    <KiTimeline>
      {incoming && (
        <>
          <KiTimelineItem>{summary}</KiTimelineItem>
          <RemoveDuringLayout
            remove={() => {
              setSummary('');
            }}
          />
        </>
      )}
    </KiTimeline>
  );
}

it('S7 skips an arrival whose committed summary is cleared before delivery', async () => {
  const spoken = announce();
  const view = await renderData(<UpdatedSummary incoming={false} />, [timeline]);
  await view.rerender(dataView(<UpdatedSummary incoming />, [timeline]));
  expect(screen.queryByText('Draft')).toBeNull();
  await advanceWindow();
  expect(spoken).not.toHaveBeenCalled();
});

async function advanceWindow(ms = 200) {
  await act(() => {
    jest.advanceTimersByTime(ms);
  });
}

it('S7 batches separate arrivals exactly 200 ms after the first registration', async () => {
  const spoken = announce();
  const feed = (size: number) => (
    <KiTimeline>
      <KiTimelineItem key="initial">Initial history</KiTimelineItem>
      {size >= 1 && <KiTimelineItem key="first">{'  Deploy   started  '}</KiTimelineItem>}
      {size >= 2 && <KiTimelineItem key="second">{'Review\npublished'}</KiTimelineItem>}
      {size >= 2 && <KiTimelineItem key="empty">{'   '}</KiTimelineItem>}
    </KiTimeline>
  );
  const view = await renderData(feed(0), [timeline]);
  await view.rerender(dataView(feed(1), [timeline]));
  await advanceWindow(199);
  expect(spoken).not.toHaveBeenCalled();
  await view.rerender(dataView(feed(2), [timeline]));
  expect(spoken).not.toHaveBeenCalled();
  await advanceWindow(1);
  expect(spoken.mock.calls).toEqual([['Deploy started\nReview published', { queue: true }]]);
  await advanceWindow();
  expect(spoken).toHaveBeenCalledTimes(1);
});

it('S7 drops an arrival removed before the 200 ms window closes', async () => {
  const spoken = announce();
  const feed = (inserted: boolean) => (
    <KiTimeline>{inserted && <KiTimelineItem>Removed before flush</KiTimelineItem>}</KiTimeline>
  );
  const view = await renderData(feed(false), [timeline]);
  await view.rerender(dataView(feed(true), [timeline]));
  await advanceWindow(100);
  await view.rerender(dataView(feed(false), [timeline]));
  await advanceWindow(100);
  expect(spoken).not.toHaveBeenCalled();
});

it.each([true, false])(
  'S7 reads the committed summary at the window boundary (resolves in time %s)',
  async (early) => {
    const spoken = announce();
    let resolve!: (text: string) => void;
    const pending = new Promise<string>((complete) => {
      resolve = complete;
    });
    const feed = (inserted: boolean) => (
      <KiTimeline>
        {inserted && (
          <KiTimelineItem>
            <Suspense fallback={<Text>Audit loading</Text>}>
              <Text>{pending}</Text>
            </Suspense>
          </KiTimelineItem>
        )}
      </KiTimeline>
    );
    const view = await renderData(feed(false), [timeline]);
    await view.rerender(dataView(feed(true), [timeline]));
    await fireEvent(first(hosts('Text')), 'textLayout', {
      nativeEvent: { lines: [{ text: 'Audit loading' }] },
    });
    expect(spoken).not.toHaveBeenCalled();
    await advanceWindow(early ? 199 : 200);
    if (!early) expect(spoken.mock.calls).toEqual([['Audit loading', { queue: true }]]);
    await act(async () => {
      resolve('Audit resolved');
      await pending;
    });
    expect(screen.getByText('Audit resolved')).toBeOnTheScreen();
    if (early) await advanceWindow(1);
    expect(spoken.mock.calls).toEqual([
      [early ? 'Audit resolved' : 'Audit loading', { queue: true }],
    ]);
    await advanceWindow(1);
    await fireEvent(first(hosts('Text')), 'textLayout', {
      nativeEvent: { lines: [{ text: 'Audit resolved' }] },
    });
    await advanceWindow();
    expect(spoken).toHaveBeenCalledTimes(1);
  },
);

it('S7 cancels a pending batch when the timeline unmounts', async () => {
  const spoken = announce();
  const feed = (inserted: boolean) => (
    <KiTimeline>{inserted && <KiTimelineItem>Pending row</KiTimelineItem>}</KiTimeline>
  );
  const schedule = jest.spyOn(globalThis, 'setTimeout');
  const cancel = jest.spyOn(globalThis, 'clearTimeout');
  const view = await renderData(feed(false), [timeline]);
  await view.rerender(dataView(feed(true), [timeline]));
  const index = schedule.mock.calls.findIndex(([, delay]) => delay === 200);
  expect(index).toBeGreaterThanOrEqual(0);
  const batch = schedule.mock.results[index]?.value;
  await advanceWindow(100);
  await view.unmount();
  expect(cancel.mock.calls.flat()).toContain(batch);
  await advanceWindow(100);
  expect(spoken).not.toHaveBeenCalled();
});

it.each([
  ['ordinary replay', 0],
  ['a 60-second wall-clock rollback', -60_000],
  ['a 60-second wall-clock advance', 60_000],
] as const)('S7 keeps the original Activity deadline after %s', async (_case, adjustment) => {
  const wallTime = new Date('2026-11-19T12:05:00Z').getTime();
  jest.setSystemTime(wallTime);
  const spoken = announce();
  const schedule = jest.spyOn(globalThis, 'setTimeout');
  const cancel = jest.spyOn(globalThis, 'clearTimeout');
  const feed = (mode: 'visible' | 'hidden', inserted: boolean) => (
    <StrictMode>
      <Activity mode={mode}>
        <KiTimeline>{inserted && <KiTimelineItem>Retained row</KiTimelineItem>}</KiTimeline>
      </Activity>
    </StrictMode>
  );
  const view = await renderData(feed('visible', false), [timeline]);
  await view.rerender(dataView(feed('visible', true), [timeline]));
  const index = schedule.mock.calls.findIndex(([, delay]) => delay === 200);
  expect(index).toBeGreaterThanOrEqual(0);
  const batch = schedule.mock.results[index]?.value;
  await advanceWindow(100);
  await view.rerender(dataView(feed('hidden', true), [timeline]));
  expect(cancel.mock.calls.flat()).toContain(batch);
  jest.setSystemTime(wallTime + 100 + adjustment);
  await advanceWindow(50);
  await view.rerender(dataView(feed('visible', true), [timeline]));
  await advanceWindow(49);
  expect(spoken).not.toHaveBeenCalled();
  await advanceWindow(1);
  expect(spoken.mock.calls).toEqual([['Retained row', { queue: true }]]);
  await advanceWindow();
  expect(spoken).toHaveBeenCalledTimes(1);
});

it('S7 reads only the visible fallback when a committed summary suspends again', async () => {
  const spoken = announce();
  const pending = new Promise<string>(() => {
    // Leave the primary branch suspended through the announcement.
  });
  const feed = (inserted: boolean, text: string | Promise<string>) => (
    <KiTimeline>
      {inserted && (
        <KiTimelineItem>
          <Suspense fallback={<Text>Visible new fallback</Text>}>
            <Text>{text}</Text>
          </Suspense>
        </KiTimelineItem>
      )}
    </KiTimeline>
  );
  const view = await renderData(feed(false, ''), [timeline]);
  await view.rerender(dataView(feed(true, 'Revealed old text'), [timeline]));
  expect(screen.getByText('Revealed old text')).toBeOnTheScreen();
  await advanceWindow(100);
  await view.rerender(dataView(feed(true, pending), [timeline]));
  expect(screen.queryByText('Revealed old text')).toBeNull();
  expect(screen.getByText('Visible new fallback')).toBeOnTheScreen();
  await advanceWindow(100);
  expect(spoken.mock.calls).toEqual([['Visible new fallback', { queue: true }]]);
});

it('S7 keeps plain Suspense fallback and resolved text in native Text hosts', async () => {
  const spoken = announce();
  let resolve!: (value: string) => void;
  const pending = new Promise<string>((complete) => {
    resolve = complete;
  });
  const feed = (inserted: boolean) => (
    <KiTimeline>
      {inserted && (
        <KiTimelineItem>
          <Suspense fallback="Loading audit">{pending}</Suspense>
        </KiTimelineItem>
      )}
    </KiTimeline>
  );
  const view = await renderData(feed(false), [timeline]);
  await view.rerender(dataView(feed(true), [timeline]));
  expect(screen.getByText('Loading audit')).toBeOnTheScreen();
  await advanceWindow();
  expect(spoken.mock.calls).toEqual([['Loading audit', { queue: true }]]);
  await act(async () => {
    resolve('Audit ready');
    await pending;
  });
  expect(screen.getByText('Audit ready')).toBeOnTheScreen();
  await advanceWindow();
  expect(spoken).toHaveBeenCalledTimes(1);
});

function pendingSummary(): Promise<string> {
  const pending = new Promise<string>(() => {
    // Keep the boundary suspended through delivery.
  });
  const then = pending.then.bind(pending);
  let reads = 0;
  Reflect.defineProperty(pending, 'then', {
    get() {
      // Stop a synchronous React retry loop before it can exhaust the heap.
      if (++reads > 120) throw new Error('Pending summary was retried without yielding');
      return then;
    },
  });
  return pending;
}

it.each(['shared', 'distinct'] as const)(
  'S7 commits two new fallbacks with %s direct promises',
  async (kind) => {
    const spoken = announce();
    const audit = pendingSummary();
    const review = kind === 'shared' ? audit : pendingSummary();
    const nested = pendingSummary();
    const view = await renderData(<KiTimeline />, [timeline]);
    await view.rerender(
      dataView(
        <KiTimeline>
          <KiTimelineItem>
            <Suspense fallback="Loading audit">{audit}</Suspense>
          </KiTimelineItem>
          <KiTimelineItem>
            <Suspense fallback={<Suspense fallback="Loading review">{nested}</Suspense>}>
              {review}
            </Suspense>
          </KiTimelineItem>
        </KiTimeline>,
        [timeline],
      ),
    );
    expect(screen.getByText('Loading audit')).toBeOnTheScreen();
    expect(screen.getByText('Loading review')).toBeOnTheScreen();
    await advanceWindow();
    expect(spoken.mock.calls).toEqual([['Loading audit\nLoading review', { queue: true }]]);
  },
  2500,
);

it('S7 announces a plain fallback together with a nested rich fallback', async () => {
  const spoken = announce();
  const audit = pendingSummary();
  const review = pendingSummary();
  const nested = pendingSummary();
  const view = await renderData(<KiTimeline />, [timeline]);
  await view.rerender(
    dataView(
      <KiTimeline>
        <KiTimelineItem>
          <Suspense fallback="Loading audit">{audit}</Suspense>
        </KiTimelineItem>
        <KiTimelineItem>
          <Suspense
            fallback={
              <View>
                <Text>{'Loading review '}</Text>
                <Suspense fallback={<Text>with attachments</Text>}>{nested}</Suspense>
              </View>
            }
          >
            {review}
          </Suspense>
        </KiTimelineItem>
      </KiTimeline>,
      [timeline],
    ),
  );
  expect(screen.getByText('Loading audit')).toBeOnTheScreen();
  expect(screen.getByText('with attachments')).toBeOnTheScreen();
  await advanceWindow();
  expect(spoken.mock.calls).toEqual([
    ['Loading audit\nLoading review with attachments', { queue: true }],
  ]);
}, 2500);

function summaryArray(pending: Promise<string>): ReactNode[] {
  const children: ReactNode[] = ['Resolved ', pending];
  let reads = 0;
  Reflect.defineProperty(children, '1', {
    get() {
      // Bound synchronous retries while keeping the promise itself untouched.
      if (++reads > 120) throw new Error('Pending array summary was retried without yielding');
      return pending;
    },
  });
  return children;
}

const ordinaryPendingSummary = () =>
  new Promise<string>(() => {
    // Keep the content pending past the announcement window.
  });

it.each([
  ['shared guarded', pendingSummary, true],
  ['distinct guarded', pendingSummary, false],
  ['shared ordinary', ordinaryPendingSummary, true],
  ['distinct ordinary', ordinaryPendingSummary, false],
] as const)(
  'S7 announces two fallbacks with %s promises inside child arrays',
  async (_kind, makePending, shared) => {
    const spoken = announce();
    const audit = makePending();
    const review = shared ? audit : makePending();
    const attachments = makePending();
    const view = await renderData(<KiTimeline />, [timeline]);
    await view.rerender(
      dataView(
        <KiTimeline>
          <KiTimelineItem>
            <Suspense fallback="Loading audit">{[summaryArray(audit)]}</Suspense>
          </KiTimelineItem>
          <KiTimelineItem>
            <Suspense
              fallback={
                <View>
                  <Text>{'Loading review '}</Text>
                  <Suspense fallback="with attachments">{summaryArray(attachments)}</Suspense>
                </View>
              }
            >
              <>{summaryArray(review)}</>
            </Suspense>
          </KiTimelineItem>
        </KiTimeline>,
        [timeline],
      ),
    );
    expect(screen.getByText('Loading audit')).toBeOnTheScreen();
    expect(screen.getByText('with attachments')).toBeOnTheScreen();
    await advanceWindow();
    expect(spoken.mock.calls).toEqual([
      ['Loading audit\nLoading review with attachments', { queue: true }],
    ]);
  },
  2500,
);

it('S7 normalizes an Activity fallback and leaves the hidden summary silent', async () => {
  const spoken = announce();
  const pending = pendingSummary();
  const feed = (mode?: 'visible' | 'hidden') => (
    <KiTimeline>
      {mode && (
        <KiTimelineItem>
          <Activity mode="visible">
            <Suspense fallback="Loading audit">{pending}</Suspense>
          </Activity>
          <Activity mode={mode}>
            <Text>Confidential draft</Text>
          </Activity>
        </KiTimelineItem>
      )}
    </KiTimeline>
  );
  const view = await renderData(feed(), [timeline]);
  await view.rerender(dataView(feed('visible'), [timeline]));
  expect(screen.getByText('Loading audit')).toBeOnTheScreen();
  expect(screen.getByText('Confidential draft')).toBeOnTheScreen();
  await view.rerender(dataView(feed('hidden'), [timeline]));
  expect(screen.queryByText('Confidential draft')).toBeNull();
  await advanceWindow();
  expect(spoken.mock.calls).toEqual([['Loading audit', { queue: true }]]);
}, 2500);

it('S7 preserves token defaults and authored paragraph styles inside Activity', async () => {
  const pending = pendingSummary();
  const ink = '#123456';
  const override = { fontSize: 24 };
  await renderData(
    <KiTimelineItem>
      <Text>Reference paragraph</Text>
      <Activity mode="visible">
        <Suspense fallback={<Text style={override}>Activity paragraph</Text>}>
          <Text>{pending}</Text>
        </Suspense>
      </Activity>
    </KiTimelineItem>,
    [timeline],
    { tokens: { 'ki-timeline-item-fg': ink } },
  );
  const defaults = styles(screen.getByText('Reference paragraph'));
  expect(defaults).toMatchObject({ color: ink });
  expect(styles(screen.getByText('Activity paragraph'))).toEqual({ ...defaults, ...override });
}, 2500);

it('S7 walks a boxless fallback and leaves the hidden primary unread', async () => {
  const spoken = announce();
  const pending = new Promise<string>(() => {
    // Keep the primary branch suspended at delivery.
  });
  const feed = (summary?: string | Promise<string>) => (
    <KiTimeline>
      {summary && (
        <KiTimelineItem>
          <Suspense
            fallback={
              <View style={{ display: 'contents' }}>
                <View style={{ display: 'none' }}>
                  <Text>Hidden audit aside</Text>
                </View>
                <Text>Visible audit fallback</Text>
              </View>
            }
          >
            <View>
              <Text>{summary}</Text>
            </View>
          </Suspense>
          {' complete'}
        </KiTimelineItem>
      )}
    </KiTimeline>
  );
  const view = await renderData(feed(), [timeline]);
  await view.rerender(dataView(feed('Old audit'), [timeline]));
  expect(screen.getByText('Old audit')).toBeOnTheScreen();
  await advanceWindow(100);
  await view.rerender(dataView(feed(pending), [timeline]));
  expect(screen.queryByText('Old audit')).toBeNull();
  expect(screen.getByText('Visible audit fallback')).toBeOnTheScreen();
  await advanceWindow(100);
  expect(spoken.mock.calls).toEqual([['Visible audit fallback complete', { queue: true }]]);
});

it('S7 detaches callback refs with React 19 cleanup semantics', async () => {
  let assigned: ViewInstance | null = null;
  const assignment = ((host: ViewInstance | null) =>
    (assigned = host)) as unknown as RefCallback<ViewInstance>;
  const release = jest.fn<() => void>();
  const attach = jest.fn<RefCallback<ViewInstance>>(() => release);
  const mounted = await renderData(
    <KiTimeline>
      <KiTimelineItem>
        <View ref={assignment} style={{ overflow: 'hidden' }}>
          <Text>Assigned</Text>
        </View>
        <View ref={attach} style={{ overflow: 'hidden' }}>
          <Text>Cleanup</Text>
        </View>
      </KiTimelineItem>
    </KiTimeline>,
    [timeline],
  );
  expect(assigned).not.toBeNull();
  expect(attach).toHaveBeenCalledTimes(1);
  await mounted.unmount();
  expect(assigned).toBeNull();
  expect(release).toHaveBeenCalledTimes(1);
  expect(attach).toHaveBeenCalledTimes(1);
});

it('S7 skips fully clipped fallbacks by layout size and reads through boxless views', async () => {
  const spoken = announce();
  const pending = pendingSummary();
  const clipped = { width: 0, height: 0, overflow: 'hidden' } as const;
  const ref = jest.fn<(view: ViewInstance | null) => void>();
  const rotated = jest.fn<(view: ViewInstance | null) => void>();
  const rotatedClip = { ...clipped, height: 24, transform: [{ rotate: '45deg' }] } as const;
  const view = await renderData(<KiTimeline />, [timeline]);
  await view.rerender(
    dataView(
      <KiTimeline>
        <KiTimelineItem>
          <Suspense
            fallback={
              <View style={{ display: 'contents', overflow: 'hidden' }}>
                <View ref={ref} style={clipped}>
                  <Text>Clipped internal text</Text>
                </View>
                <View style={{ ...clipped, height: 20 }}>
                  <Text>Clipped narrow paragraph</Text>
                </View>
                <View ref={rotated} style={rotatedClip}>
                  <Text>Clipped rotated paragraph</Text>
                </View>
                <View style={{ ...clipped, width: 20, height: 20 }}>
                  <Text>{'Visible loading text '}</Text>
                </View>
                <View style={{ ...rotatedClip, width: 0.25 }}>
                  <Text>{'with fractional layout width '}</Text>
                </View>
                <View style={{ width: 0, height: 0 }}>
                  <Text>with overflowing text</Text>
                </View>
              </View>
            }
          >
            <Text>{pending}</Text>
          </Suspense>
        </KiTimelineItem>
      </KiTimeline>,
      [timeline],
    ),
  );
  expect(ref).toHaveBeenCalledWith(expect.objectContaining({ nodeName: 'RN:View' }));
  const rotatedBounds = rotated.mock.calls[0]?.[0]?.getBoundingClientRect();
  expect(rotatedBounds?.width).toBeGreaterThan(0);
  expect(rotatedBounds?.height).toBeGreaterThan(0);
  await advanceWindow();
  expect(spoken.mock.calls).toEqual([
    ['Visible loading text with fractional layout width with overflowing text', { queue: true }],
  ]);
}, 2500);

it('S7 skips an authored paragraph clipped to zero layout height before rotation', async () => {
  const spoken = announce();
  const pending = pendingSummary();
  const rotated = jest.fn<(paragraph: TextInstance | null) => void>();
  const view = await renderData(<KiTimeline />, [timeline]);
  await view.rerender(
    dataView(
      <KiTimeline>
        <KiTimelineItem>
          <Suspense
            fallback={
              <>
                <Text
                  ref={rotated}
                  style={{ height: 0, overflow: 'hidden', transform: [{ rotate: '45deg' }] }}
                >
                  Clipped authored paragraph
                </Text>
                <Text>Visible authored paragraph</Text>
              </>
            }
          >
            <Text>{pending}</Text>
          </Suspense>
        </KiTimelineItem>
      </KiTimeline>,
      [timeline],
    ),
  );
  const rotatedBounds = rotated.mock.calls[0]?.[0]?.getBoundingClientRect();
  expect(rotatedBounds?.width).toBeGreaterThan(0);
  expect(rotatedBounds?.height).toBeGreaterThan(0);
  await advanceWindow();
  expect(spoken.mock.calls).toEqual([['Visible authored paragraph', { queue: true }]]);
}, 2500);

it('S7 skips a clipped paragraph after adding onPress replaces its native host', async () => {
  const spoken = announce();
  const pending = pendingSummary();
  const press = jest.fn();
  const detach = jest.fn<() => void>();
  const paragraphRef = jest.fn<(paragraph: TextInstance | null) => typeof detach>(() => detach);
  const text = 'Clipped pressable paragraph';
  const feed = (inserted: boolean, pressable = false) => (
    <KiTimeline>
      {inserted && (
        <KiTimelineItem>
          <Suspense
            fallback={
              <>
                <Text
                  ref={paragraphRef}
                  onPress={pressable ? press : undefined}
                  style={{ height: 0, overflow: 'hidden', transform: [{ rotate: '45deg' }] }}
                >
                  {text}
                </Text>
                <Text>Visible loading text</Text>
              </>
            }
          >
            <Text>{pending}</Text>
          </Suspense>
        </KiTimelineItem>
      )}
    </KiTimeline>
  );
  const view = await renderData(feed(false), [timeline]);
  await view.rerender(dataView(feed(true), [timeline]));
  const original = screen.getByText(text);
  await advanceWindow(100);
  await view.rerender(dataView(feed(true, true), [timeline]));
  expect(screen.getByText(text)).not.toBe(original);
  await advanceWindow(100);
  expect(spoken.mock.calls).toEqual([['Visible loading text', { queue: true }]]);
  expect(paragraphRef).toHaveBeenCalledTimes(2);
  expect(paragraphRef.mock.calls[1]?.[0]).not.toBe(paragraphRef.mock.calls[0]?.[0]);
  expect(detach).toHaveBeenCalledTimes(1);
  await view.unmount();
  expect(detach).toHaveBeenCalledTimes(2);
}, 2500);

it('S7 gives authored fallback paragraphs the summary defaults and honors explicit styles', async () => {
  const pending = new Promise<string>(() => {
    // Keep the two fallbacks committed.
  });
  const ink = '#123456';
  const override = { color: '#765432', fontSize: 24 };
  await renderData(
    <KiTimeline>
      <KiTimelineItem>Default paragraph</KiTimelineItem>
      <KiTimelineItem>
        <Suspense fallback={<Text>Inherited paragraph</Text>}>
          <Text>{pending}</Text>
        </Suspense>
      </KiTimelineItem>
      <KiTimelineItem>
        <Suspense fallback={<Text style={override}>Authored paragraph</Text>}>
          <Text>{pending}</Text>
        </Suspense>
      </KiTimelineItem>
    </KiTimeline>,
    [timeline],
    { tokens: { 'ki-timeline-item-fg': ink } },
  );
  const defaults = styles(screen.getByText('Default paragraph'));
  expect(defaults).toMatchObject({ color: ink, fontSize: expect.any(Number) });
  expect(styles(screen.getByText('Inherited paragraph'))).toEqual(defaults);
  expect(styles(screen.getByText('Authored paragraph'))).toEqual({ ...defaults, ...override });
});

it('S7 batches plain and boxless fallbacks at the original deadline after a forward clock jump', async () => {
  const wallTime = new Date('2026-11-19T12:05:00Z').getTime();
  jest.setSystemTime(wallTime);
  const spoken = announce();
  const pending = new Promise<string>(() => {
    // Keep both fallbacks visible when the batch resumes.
  });
  const feed = (mode: 'visible' | 'hidden', inserted: boolean) => (
    <Activity mode={mode}>
      <KiTimeline>
        {inserted && (
          <>
            <KiTimelineItem>
              <Suspense fallback="Loading audit">{pending}</Suspense>
            </KiTimelineItem>
            <KiTimelineItem>
              <Suspense
                fallback={
                  <View style={{ display: 'contents' }}>
                    <Text>Loading review</Text>
                  </View>
                }
              >
                <Text>{pending}</Text>
              </Suspense>
            </KiTimelineItem>
          </>
        )}
      </KiTimeline>
    </Activity>
  );
  const view = await renderData(feed('visible', false), [timeline]);
  await view.rerender(dataView(feed('visible', true), [timeline]));
  await advanceWindow(100);
  await view.rerender(dataView(feed('hidden', true), [timeline]));
  jest.setSystemTime(wallTime + 60_100);
  await advanceWindow(50);
  await view.rerender(dataView(feed('visible', true), [timeline]));
  await advanceWindow(49);
  expect(spoken).not.toHaveBeenCalled();
  await advanceWindow(1);
  expect(spoken.mock.calls).toEqual([['Loading audit\nLoading review', { queue: true }]]);
});

const unkeyedShapes: [string, (rows: ReactElement[]) => ReactNode][] = [
  ['direct array', (rows) => rows],
  ['normalized array', (rows) => Children.toArray(rows)],
  ['mapped array', (rows) => Children.map(rows, (row) => [row])],
];

it.each(unkeyedShapes)(
  'S7 announces only the new row and keeps the original disclosure across a %s prepend',
  async (_name, shape) => {
    const spoken = announce();
    const feed = (labels: string[]) => (
      <KiTimeline>
        {shape(
          labels.map((label) => (
            <KiTimelineItem detailsLabel={label} details={`${label} details`}>
              {`${label} summary`}
            </KiTimelineItem>
          )),
        )}
      </KiTimeline>
    );
    const view = await renderData(feed(['First', 'Second']), [timeline]);
    await fireEvent.press(screen.getByRole('button', { name: 'First' }));
    await view.rerender(dataView(feed(['New', 'First', 'Second']), [timeline]));
    expect(state(screen.getByRole('button', { name: 'New' })).expanded).toBe(false);
    expect(state(screen.getByRole('button', { name: 'First' })).expanded).toBe(true);
    await advanceWindow();
    expect(spoken).toHaveBeenCalledTimes(1);
    expect(spoken).toHaveBeenCalledWith('New summary', { queue: true });
  },
);

it.each([
  { name: 'a host view', Surface: View },
  { name: 'a modal surface', Surface: Modal },
])(
  'S15 announces a committed summary through a boxless native host inside $name',
  async ({ Surface }) => {
    const spoken = announce();
    const feed = (arrived: boolean) => (
      <Surface>
        <KiTimeline>
          <KiTimelineItem key="initial">Initial review</KiTimelineItem>
          {arrived && (
            <KiTimelineItem key="release">
              {createElement(
                'CustomTimelineHost',
                {},
                <View style={{ display: 'none' }}>
                  <Text>Hidden draft</Text>
                </View>,
                <Text>Release shipped</Text>,
              )}
            </KiTimelineItem>
          )}
        </KiTimeline>
      </Surface>
    );
    const view = await renderData(feed(false), [timeline]);
    await advanceWindow();
    expect(spoken).not.toHaveBeenCalled();
    await view.rerender(dataView(feed(true), [timeline]));
    await advanceWindow();
    await advanceWindow();
    expect(spoken.mock.calls).toEqual([['Release shipped', { queue: true }]]);
  },
);

it('S7 S15 announces two portalled paragraphs and keeps inline text together', async () => {
  const fabric = jest.requireActual<{
    createPortal: (content: ReactNode, container: object) => ReactPortal;
  }>('react-native/Libraries/Renderer/implementations/ReactFabric-dev');
  const root = createRoot({ textComponentTypes: ['Text'] });
  // The Fabric portal factory uses a native tag on device. The reconciler in
  // Jest targets the separate test-renderer root's container instead.
  const target = Reflect.get(root.container, 'instance') as object;
  const spoken = announce();
  const feed = (arrived: boolean) => (
    <>
      {fabric.createPortal(
        <KiTimeline>
          <KiTimelineItem key="initial">Initial review</KiTimelineItem>
          {arrived && (
            <KiTimelineItem key="release">
              {createElement(
                'CustomTimelineHost',
                {},
                <Text>
                  Re<Text>lease</Text> shipped
                </Text>,
                <Text>Review next</Text>,
              )}
            </KiTimelineItem>
          )}
        </KiTimeline>,
        target,
      )}
    </>
  );
  const view = await renderData(feed(false), [timeline]);
  expect(root.container.children.length).toBeGreaterThan(0);
  expect(screen.queryByText('Initial review')).toBeNull();
  await advanceWindow();
  expect(spoken).not.toHaveBeenCalled();
  await view.rerender(dataView(feed(true), [timeline]));
  await advanceWindow();
  await advanceWindow();
  expect(spoken.mock.calls).toEqual([['Release shipped Review next', { queue: true }]]);
  await view.unmount();
  expect(root.container.children).toHaveLength(0);
  await act(() => {
    root.unmount();
  });
});
