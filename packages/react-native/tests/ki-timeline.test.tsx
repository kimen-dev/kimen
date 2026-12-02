// @native:ki-timeline
// @spec:114-ki-timeline
import { expect, it } from '@jest/globals';
import { KiTimeline } from '@kimen/react-native/ki-timeline';
import { KiTimelineItem } from '@kimen/react-native/ki-timeline-item';
import { tokens as timeline } from '@kimen/react-native/theme/onmars/ki-timeline';
import { screen } from '@testing-library/react-native';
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
