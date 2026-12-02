// @native:ki-timeline
// @spec:114-ki-timeline
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, jest } from '@jest/globals';
import { KiTimeline } from '@kimen/react-native/ki-timeline';
import { KiTimelineItem } from '@kimen/react-native/ki-timeline-item';
import { tokens as timeline } from '@kimen/react-native/theme/onmars/ki-timeline';
import { act, fireEvent, screen, within } from '@testing-library/react-native';
import {
  Activity,
  Children,
  Fragment,
  StrictMode,
  Suspense,
  useEffect,
  useRef,
  useState,
} from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { dataView, renderData } from './data-support.js';
import { announce, first, hosts, state, styles } from './support.js';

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

it('S1 S2 keeps the order of the authored rows and lets the host reorder them', async () => {
  const spoken = announce();
  const view = await renderData(feed(), [timeline]);
  expect(rows()).toEqual(['Review', 'Undated', 'Deploy', 'Ship']);
  await view.rerender(dataView(feed('oldest-first'), [timeline]));
  expect(rows()).toEqual(['Review', 'Undated', 'Deploy', 'Ship']);
  await view.rerender(dataView(feed('oldest-first', true), [timeline]));
  expect(rows()).toEqual(['Ship', 'Deploy', 'Undated', 'Review']);
  expect(spoken).not.toHaveBeenCalled();
});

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
  expect(spoken).toHaveBeenCalledTimes(1);
  expect(spoken).toHaveBeenCalledWith('Retry requested\nPreview deployed', { queue: true });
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
  expect(spoken).not.toHaveBeenCalled();
  await act(async () => {
    resolve(<KiTimelineItem>First</KiTimelineItem>);
    await delayed;
  });
  expect(spoken).toHaveBeenCalledTimes(1);
  expect(spoken).toHaveBeenCalledWith('First', { queue: true });
  const row = (title: string) =>
    first(
      hosts('View').filter(
        (node) => node.props.role === 'listitem' && within(node).queryByText(title),
      ),
    );
  const hasConnector = (title: string) =>
    row(title).queryAll((node) => styles(node).borderStartWidth !== undefined).length > 0;
  expect(hasConnector('First')).toBe(false);
  expect(hasConnector('Second')).toBe(true);
  await fireEvent(row('Second'), 'layout', { nativeEvent: { layout: { y: 64 } } });
  await fireEvent(row('First'), 'layout', { nativeEvent: { layout: { y: 0 } } });
  expect(hasConnector('First')).toBe(true);
  expect(hasConnector('Second')).toBe(false);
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
    (rows) =>
      rows.map((row) => <Fragment {...(row.key === null ? {} : { key: row.key })}>{row}</Fragment>),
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

it.each(compositions)('S7 follows mounted instances through %s', async (_name, compose) => {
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
    expect(spoken).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'A' }));
    await view.rerender(dataView(feed(['New', 'B', 'A']), [timeline]));
    expect(spoken).toHaveBeenCalledTimes(1);
    expect(spoken).toHaveBeenCalledWith(keyed ? 'New' : 'A', { queue: true });
    expect(screen.getByText(keyed ? 'A details' : 'New details')).toBeOnTheScreen();
    expect(screen.queryByText(keyed ? 'New details' : 'A details')).toBeNull();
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
  ['fragment and array', (row) => <>{row}</>, (row) => [row]],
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

it.each(shapes)('S7 follows plain React across %s in both directions', async (_name, from, to) => {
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
    expect(spoken).not.toHaveBeenCalled();
    for (const shape of [to, from]) {
      await row.openAndIncrement();
      const mounted = row.referenceMounts.mock.calls.length;
      spoken.mockClear();
      await view.rerender(dataView(feed(shape), [timeline]));
      row.expectSameState();
      const arrivals = row.referenceMounts.mock.calls.length - mounted;
      expect(spoken).toHaveBeenCalledTimes(arrivals);
      if (arrivals) expect(spoken).toHaveBeenCalledWith('A', { queue: true });
    }
    await view.unmount();
    spoken.mockClear();
  }
});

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
    expect(spoken).not.toHaveBeenCalled();
    await view.rerender(dataView(feed(true), [timeline]));
    await act(async () => {
      resolveNative(row.native);
      resolveReference(row.reference);
      await referencePromise;
    });
    row.expectSameState();
    expect(row.nativeMounts).toHaveBeenCalledTimes(1);
    expect(spoken).not.toHaveBeenCalled();
    await row.openAndIncrement();
    await view.rerender(dataView(feed(false), [timeline]));
    row.expectSameState();
    expect(row.nativeMounts).toHaveBeenCalledTimes(1);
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
    expect(spoken).not.toHaveBeenCalled();
    await view.rerender(dataView(feed('visible', true), [timeline]));
    expect(spoken).toHaveBeenCalledTimes(1);
    expect(spoken).toHaveBeenCalledWith('Added row', { queue: true });
    await added.openAndIncrement();
    await view.rerender(dataView(feed('hidden', true), [timeline]));
    await view.rerender(dataView(feed('visible', true), [timeline]));
    added.expectSameState();
    expect(added.nativeMounts).toHaveBeenCalledTimes(1);
    expect(spoken).toHaveBeenCalledTimes(1);
    expect(spoken).toHaveBeenLastCalledWith('Added row', { queue: true });
    await view.rerender(dataView(feed('visible', false), [timeline]));
    await view.rerender(dataView(feed('visible', true), [timeline]));
    added.expectSameState();
    expect(added.nativeMounts).toHaveBeenCalledTimes(2);
    expect(spoken).toHaveBeenCalledTimes(2);
    expect(spoken).toHaveBeenLastCalledWith('Added row', { queue: true });
  },
);

it('S7 renders the authored children without React child-traversal helpers', () => {
  const source = readFileSync(join(__dirname, '../src/ki-timeline.tsx'), 'utf8');
  expect(source).not.toMatch(/\b(?:Children|cloneElement|isValidElement)\b/u);
});
