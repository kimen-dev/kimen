// @native:ki-timeline-item
// @spec:114-ki-timeline
import { afterEach, expect, it, jest } from '@jest/globals';
import '@kimen/react-native/icons/circle-x';
import { KiTimeline } from '@kimen/react-native/ki-timeline';
import { KiTimelineItem } from '@kimen/react-native/ki-timeline-item';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { tokens as timeline } from '@kimen/react-native/theme/onmars/ki-timeline';
import { fireEvent, screen } from '@testing-library/react-native';
import { Dimensions, I18nManager, Text, View } from 'react-native';
import { dataView, renderData } from './data-support.js';
import { first, hosts, state, styles } from './support.js';

afterEach(() => {
  jest.useRealTimers();
});

it('S3 shows relative and absolute labels, omitting impossible dates', async () => {
  jest.useFakeTimers({ now: new Date('2026-11-19T12:05:00Z') });
  await renderData(
    <KiTimeline>
      <KiTimelineItem datetime="2026-11-19T12:00:00Z">Recent</KiTimelineItem>
      <KiTimelineItem datetime="2026-11-01">Older</KiTimelineItem>
      <KiTimelineItem datetime="2026-11-31">Invalid</KiTimelineItem>
    </KiTimeline>,
    [timeline],
  );
  expect(screen.getByText(new Intl.RelativeTimeFormat().format(-5, 'minute'))).toBeOnTheScreen();
  expect(
    screen.getByText(
      new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(2026, 10, 1)),
    ),
  ).toBeOnTheScreen();
  expect(screen.getAllByText(/./u)).toHaveLength(5);
});

it('S4 S6 uses the supplied marker in place of a decorative glyph', async () => {
  const row = (
    <KiTimelineItem iconName="circle-x" tone="danger">
      Deploy to preview failed
    </KiTimelineItem>
  );
  const view = await renderData(row, [timeline]);
  expect(hosts('RNSVGSvgView')).toHaveLength(1);
  expect(screen.queryByRole('image')).toBeNull();
  expect(screen.getByText('Deploy to preview failed')).toBeOnTheScreen();
  await view.rerender(
    dataView(
      <KiTimelineItem iconName="circle-x" start={<>AL {2}</>}>
        Deploy to preview failed
      </KiTimelineItem>,
      [timeline],
    ),
  );
  expect(hosts('RNSVGSvgView')).toHaveLength(0);
  expect(screen.getByText('AL ', { includeHiddenElements: true })).toBeOnTheScreen();
  expect(screen.getByText('2', { includeHiddenElements: true })).toBeOnTheScreen();
});

it('S5 S10 S12 reveals details immediately through the accessible action with a scaled 44 dp target', async () => {
  const theme = (options?: Parameters<typeof selectNativeTheme>[0]) =>
    selectNativeTheme({ ...options, reducedMotion: true });
  const windowSize = Dimensions.get('window');
  jest.spyOn(Dimensions, 'get').mockReturnValue({ ...windowSize, fontScale: 2 });
  await renderData(
    <KiTimelineItem details={<>Attempt {2}</>}>Deployment</KiTimelineItem>,
    [timeline],
    { theme, density: 'touch' },
  );
  const details = screen.getByRole('button', { name: 'Details' });
  expect(styles(details)).toMatchObject({ minWidth: 44, minHeight: 44 });
  expect(state(details).expanded).toBe(false);
  await fireEvent(details, 'accessibilityTap');
  expect(screen.getByText('Attempt ')).toBeOnTheScreen();
  expect(screen.getByText('2')).toBeOnTheScreen();
  expect(state(screen.getByRole('button', { name: 'Details' })).expanded).toBe(true);
});

it('S8 S9 S11 S13 uses token-backed marks, connector and timestamp with contrast, colours and RTL', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  const theme = (options?: Parameters<typeof selectNativeTheme>[0]) =>
    selectNativeTheme({ ...options, increasedContrast: true });
  await renderData(
    <KiTimeline>
      <KiTimelineItem tone="danger" datetime="2026-11-19">
        Error
      </KiTimelineItem>
      <KiTimelineItem>Follow up</KiTimelineItem>
    </KiTimeline>,
    [timeline],
    {
      theme,
      tokens: {
        'ki-timeline-dot-danger-bg': '#112233',
        'ki-timeline-dot-danger-fg': '#ffffff',
        'ki-timeline-line': '#445566',
        'ki-timeline-time-fg': '#778899',
      },
    },
  );
  const viewStyles = hosts('View').map(styles);
  expect(viewStyles).toContainEqual(
    expect.objectContaining({ direction: 'rtl', flexDirection: 'row' }),
  );
  expect(viewStyles).toContainEqual(
    expect.objectContaining({ backgroundColor: '#112233', borderWidth: 1 }),
  );
  expect(viewStyles).toContainEqual(expect.objectContaining({ backgroundColor: '#ffffff' }));
  expect(viewStyles).toContainEqual(
    expect.objectContaining({ borderStartColor: '#445566', borderStartWidth: 1 }),
  );
  expect(styles(screen.getByText(/\d/u)).color).toBe('#778899');
});

it('S13 paints the unadorned marker for each remaining status tone', async () => {
  for (const tone of ['primary', 'success', 'warning'] as const) {
    const view = await renderData(<KiTimelineItem tone={tone}>Recorded</KiTimelineItem>, [
      timeline,
    ]);
    const ink = timeline.select({})[`ki-timeline-dot-${tone}-fg`];
    expect(hosts('View').map(styles)).toContainEqual(
      expect.objectContaining({ backgroundColor: ink }),
    );
    await view.unmount();
  }
});

function absoluteTimelineTime(datetime: string): string {
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(datetime),
  );
}

it('S3 shows the absolute date when the platform relative formatter is missing', async () => {
  jest.useFakeTimers({ now: new Date('2026-11-19T12:05:00Z') });
  const descriptor = Object.getOwnPropertyDescriptor(Intl, 'RelativeTimeFormat');
  Reflect.deleteProperty(Intl, 'RelativeTimeFormat');
  try {
    const datetime = '2026-11-19T12:00:00Z';
    await renderData(<KiTimelineItem datetime={datetime}>Recent event</KiTimelineItem>, [timeline]);
    expect(screen.getByText(absoluteTimelineTime(datetime))).toBeOnTheScreen();
  } finally {
    if (descriptor) Object.defineProperty(Intl, 'RelativeTimeFormat', descriptor);
  }
});

it.each(['construction', 'formatting'])(
  'S3 falls back to the absolute date when relative %s rejects',
  async (failure) => {
    jest.useFakeTimers({ now: new Date('2026-11-19T12:05:00Z') });
    const reject = () => {
      throw new RangeError('Relative formatting rejected');
    };
    const RelativeFormatter = Intl.RelativeTimeFormat;
    jest.spyOn(Intl, 'RelativeTimeFormat').mockImplementation(function (locale, options) {
      if (failure === 'construction') reject();
      return Object.assign(new RelativeFormatter(locale, options), { format: reject });
    });
    const datetime = '2026-11-19T12:00:00Z';
    await renderData(<KiTimelineItem datetime={datetime}>Recent event</KiTimelineItem>, [timeline]);
    expect(screen.getByText(absoluteTimelineTime(datetime))).toBeOnTheScreen();
  },
);

it('S3 keeps the event readable when the absolute timestamp also rejects', async () => {
  jest.useFakeTimers({ now: new Date('2026-11-19T12:05:00Z') });
  const reject = () => {
    throw new RangeError('Formatting rejected');
  };
  jest.spyOn(Intl, 'RelativeTimeFormat').mockImplementation(reject);
  const DateFormatter = Intl.DateTimeFormat;
  jest.spyOn(Intl, 'DateTimeFormat').mockImplementation(function (locale, options) {
    if (options?.dateStyle === 'medium') reject();
    return new DateFormatter(locale, options);
  });
  await renderData(<KiTimelineItem datetime="2026-11-17T12:00:00Z">Recent event</KiTimelineItem>, [
    timeline,
  ]);
  expect(screen.getAllByText(/./u)).toEqual([screen.getByText('Recent event')]);
});

it('S4 S5 S10 treats a collection of empty marker and details children as absent', async () => {
  await renderData(
    <KiTimelineItem
      iconName="circle-x"
      start={[false, null, undefined]}
      details={[false, null, undefined]}
    >
      Deployment
    </KiTimelineItem>,
    [timeline],
  );
  expect(screen.queryByRole('button', { name: 'Details' })).toBeNull();
  expect(hosts('RNSVGSvgView')).toHaveLength(1);
});

it('S14 two activations of the disclosure close the details and leave the label nonselectable', async () => {
  await renderData(
    <KiTimelineItem details="Deploy finished" detailsLabel="Deployment details">
      Deployment
    </KiTimelineItem>,
    [timeline],
    { theme: (input) => selectNativeTheme({ ...input, reducedMotion: true }) },
  );
  const details = () => screen.getByRole('button', { name: 'Deployment details' });
  const label = () => screen.getByText('Deployment details');
  expect(state(details()).expanded).toBe(false);
  await fireEvent.press(label());
  expect(screen.getByText('Deploy finished')).toBeOnTheScreen();
  await fireEvent.press(label());
  expect(screen.queryByText('Deploy finished')).toBeNull();
  expect(state(details()).expanded).toBe(false);
  expect(label().props.selectable).not.toBe(true);
});

it('S5 S12 presents the details action as a secondary disclosure with a changing chevron', async () => {
  await renderData(<KiTimelineItem details="Output">Deploy failed</KiTimelineItem>, [timeline]);
  const button = () => screen.getByRole('button', { name: 'Details' });
  const path = () => hosts('RNSVGPath')[0]?.props.d;
  const closed = path();
  expect(closed).toBeDefined();
  const paint = first(button().queryAll((node) => node.type.startsWith('View')));
  expect(styles(paint).borderWidth).toBeGreaterThan(0);
  await fireEvent.press(button());
  expect(path()).not.toBe(closed);
  expect(state(button()).expanded).toBe(true);
});

it('S6 renders adjacent summary fragments together without merging independent blocks', async () => {
  await renderData(
    <KiTimelineItem>
      {['Luis Perez', ' merged a fix']}
      <View>
        <Text>Follow up</Text>
      </View>
    </KiTimelineItem>,
    [timeline],
  );
  expect(screen.getByText('Luis Perez merged a fix')).toBeOnTheScreen();
  expect(screen.getByText('Follow up')).toBeOnTheScreen();
});
