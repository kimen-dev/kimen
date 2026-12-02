// @native:ki-timeline
// @spec:114-ki-timeline
import { expect, it, jest } from '@jest/globals';
import { KiTimeline } from '@kimen/react-native/ki-timeline';
import { KiTimelineItem } from '@kimen/react-native/ki-timeline-item';
import { tokens as timeline } from '@kimen/react-native/theme/onmars/ki-timeline';
import { fireEvent, screen } from '@testing-library/react-native';
import { Children, Fragment, StrictMode, useEffect, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { dataView, renderData } from './data-support.js';
import { announce, first, hosts, state } from './support.js';

function feed(order?: 'oldest-first') {
  return (
    <KiTimeline label="Activity" {...(order ? { order } : {})}>
      <KiTimelineItem datetime="2026-11-18">Review</KiTimelineItem>
      <KiTimelineItem>Undated</KiTimelineItem>
      <KiTimelineItem datetime="2026-11-19">Deploy</KiTimelineItem>
      <KiTimelineItem datetime="2026-11-19">Ship</KiTimelineItem>
    </KiTimeline>
  );
}

function rows() {
  return screen.getAllByText(/^(Review|Undated|Deploy|Ship)$/u).map((text) => text.children[0]);
}

it('S1 S2 sorts dated rows stably and silently reorders the mounted feed', async () => {
  const spoken = announce();
  const view = await renderData(feed(), [timeline]);
  expect(rows()).toEqual(['Deploy', 'Ship', 'Review', 'Undated']);
  await view.rerender(dataView(feed('oldest-first'), [timeline]));
  expect(rows()).toEqual(['Review', 'Deploy', 'Ship', 'Undated']);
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

function ReferenceRow({ mounted }: { mounted: () => void }) {
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    mounted();
  }, [mounted]);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Reference"
      accessibilityState={{ expanded }}
      onPress={() => {
        setExpanded(!expanded);
      }}
    >
      <Text>{expanded ? 'Reference details' : 'Reference summary'}</Text>
    </Pressable>
  );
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
];

it.each(shapes)('S7 follows plain React across %s in both directions', async (_name, from, to) => {
  const spoken = announce();
  const mounted = jest.fn();
  for (const key of ['row', undefined]) {
    const feed = (shape: Shape) => (
      <>
        <KiTimeline>{shape(item('A', key))}</KiTimeline>
        <View>{shape(<ReferenceRow key={key} mounted={mounted} />)}</View>
      </>
    );
    const view = await renderData(feed(from), [timeline]);
    const timelineRow = () => screen.getByRole('button', { name: 'A' });
    const referenceRow = () => screen.getByRole('button', { name: 'Reference' });
    expect(mounted).toHaveBeenCalledTimes(1);
    expect(spoken).not.toHaveBeenCalled();
    for (const shape of [to, from]) {
      if (!state(referenceRow()).expanded) {
        await fireEvent.press(timelineRow());
        await fireEvent.press(referenceRow());
      }
      expect(state(timelineRow()).expanded).toBe(true);
      expect(state(referenceRow()).expanded).toBe(true);
      mounted.mockClear();
      spoken.mockClear();
      await view.rerender(dataView(feed(shape), [timeline]));
      expect(state(timelineRow()).expanded).toBe(state(referenceRow()).expanded);
      expect(spoken).toHaveBeenCalledTimes(mounted.mock.calls.length);
      if (mounted.mock.calls.length) expect(spoken).toHaveBeenCalledWith('A', { queue: true });
    }
    await view.unmount();
    mounted.mockClear();
    spoken.mockClear();
  }
});
