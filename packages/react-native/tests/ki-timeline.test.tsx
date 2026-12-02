// @native:ki-timeline
// @spec:114-ki-timeline
import { expect, it, jest } from '@jest/globals';
import { KiTimeline } from '@kimen/react-native/ki-timeline';
import { KiTimelineItem } from '@kimen/react-native/ki-timeline-item';
import { tokens as timeline } from '@kimen/react-native/theme/onmars/ki-timeline';
import { fireEvent, screen } from '@testing-library/react-native';
import { Children } from 'react';
import { dataView, renderData } from './data-support.js';
import { announce, first, hosts } from './support.js';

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

it('S7 skips positional announcement identity and keeps disclosure with an authored key', async () => {
  const spoken = announce();
  const warning = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  const feed = (prepend: boolean, addKeyed = false) => (
    <KiTimeline>
      {prepend && (
        <KiTimelineItem details="New details" detailsLabel="New">
          Inserted
        </KiTimelineItem>
      )}
      <KiTimelineItem details="First details" detailsLabel="First">
        First row
      </KiTimelineItem>
      <KiTimelineItem details="Second details" detailsLabel="Second">
        Second row
      </KiTimelineItem>
      <KiTimelineItem key="stable" details="Stable details" detailsLabel="Stable">
        Stable row
      </KiTimelineItem>
      {addKeyed && <KiTimelineItem key="next">Next keyed row</KiTimelineItem>}
    </KiTimeline>
  );
  const view = await renderData(feed(false), [timeline]);
  await fireEvent.press(screen.getByRole('button', { name: 'First' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Stable' }));
  await view.rerender(dataView(feed(true), [timeline]));
  expect(spoken).not.toHaveBeenCalled();
  expect(screen.queryByText('First details')).toBeNull();
  expect(screen.queryByText('New details')).toBeNull();
  expect(screen.getByText('Stable details')).toBeOnTheScreen();
  await view.rerender(dataView(feed(true, true), [timeline]));
  expect(spoken).toHaveBeenCalledTimes(1);
  expect(spoken).toHaveBeenCalledWith('Next keyed row', { queue: true });
  expect(
    warning.mock.calls.filter(
      ([message]) => typeof message === 'string' && message.includes('stable keys'),
    ),
  ).toHaveLength(1);
});

it('S7 excludes synthetic keys even when callers already normalized a nested feed', async () => {
  const spoken = announce();
  jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  const feed = (labels: string[]) => (
    <KiTimeline>
      {Children.toArray([
        labels.map((label) => (
          <KiTimelineItem details={`${label} details`} detailsLabel={label}>
            {label}
          </KiTimelineItem>
        )),
        <KiTimelineItem key="authored" details="Keyed details" detailsLabel="Stable">
          Keyed
        </KiTimelineItem>,
      ])}
    </KiTimeline>
  );
  const view = await renderData(feed(['A', 'B']), [timeline]);
  await fireEvent.press(screen.getByRole('button', { name: 'A' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Stable' }));
  await view.rerender(dataView(feed(['New', 'A', 'B']), [timeline]));
  expect(spoken).not.toHaveBeenCalled();
  expect(screen.queryByText('New details')).toBeNull();
  expect(screen.getByText('Keyed details')).toBeOnTheScreen();
});

it('S7 discards mapped positional keys while retaining authored disclosures', async () => {
  const spoken = announce();
  jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  const feed = (labels: string[]) => {
    const rows = labels.map((label) => (
      <KiTimelineItem details={`${label} details`} detailsLabel={label}>
        {label}
      </KiTimelineItem>
    ));
    return (
      <KiTimeline>
        {Children.map(rows, (row) => [row])}
        {Children.map(
          [
            <KiTimelineItem key="stable" details="Stable details" detailsLabel="Stable">
              Keyed row
            </KiTimelineItem>,
          ],
          (row) => [[row]],
        )}
      </KiTimeline>
    );
  };
  const view = await renderData(feed(['A', 'B']), [timeline]);
  for (const name of ['A', 'Stable']) await fireEvent.press(screen.getByRole('button', { name }));
  await view.rerender(dataView(feed(['New', 'A', 'B']), [timeline]));
  expect(spoken).not.toHaveBeenCalled();
  expect(screen.queryByText('New details')).toBeNull();
  expect(screen.queryByText('A details')).toBeNull();
  expect(screen.getByText('Stable details')).toBeOnTheScreen();
});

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
