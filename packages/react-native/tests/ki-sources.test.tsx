// @native:ki-sources
// @spec:110-ki-sources
import { URL as NodeURL } from 'node:url';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { I18nManager, Linking } from 'react-native';
import { renderThemed, styles, themed } from './support.js';
import { malformedSourceURLs } from './source-url-fixtures.js';
import { formContrast } from '../src/form-contrast.js';
import { increasedTheme } from './visual-contrast.fixture.js';
import { KiCitation } from '@kimen/react-native/ki-citation';
import {
  invalidJoinerHost,
  networkPathSource,
  numericSiblingOrigin,
  numericSiblingUrls,
} from '../../elements/browser-tests/fixtures/idna-hosts.js';
import { KiSources } from '@kimen/react-native/ki-sources';
import { KiSource } from '@kimen/react-native/ki-source';

import { nativeThemeNames, themeGroups, themeSelector } from './theme-support.js';

const tags = [
  'ki-button',
  'ki-icon',
  'ki-icon-button',
  'ki-spinner',
  'ki-sources',
  'ki-source',
] as const;
const options = { groups: themeGroups('onmars', ...tags) };

it.each(numericSiblingUrls)('S2 shows and dispatches the grouped IDNA host of %s', async (href) => {
  const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  try {
    await renderThemed(
      <KiSources open>
        <KiSource href={href} sourceTitle="International source" />
      </KiSources>,
      options,
    );
    expect(screen.getByText('123.xn--mgbh0fb.example')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('link', { name: 'International source' }));
    expect(openURL).toHaveBeenCalledWith(`${numericSiblingOrigin}/x`);
  } finally {
    openURL.mockRestore();
  }
});

it.each([
  ...malformedSourceURLs.map(([href]) => ['malformed A-label', href] as const),
  ['network-path', networkPathSource],
  ['invalid ContextJ', `https://${invalidJoinerHost}/`],
])('S4 omits a %s source from both links and count', async (_label, href) => {
  await renderThemed(
    <KiSources open>
      <KiSource href={href} sourceTitle="Rejected source" />
      <KiSource href="https://0.xn--4db.example/" sourceTitle="Valid source" />
    </KiSources>,
    options,
  );
  expect(screen.getAllByRole('link')).toEqual([screen.getByRole('link', { name: 'Valid source' })]);
  expect(screen.getByRole('button', { name: '1 source' })).toBeOnTheScreen();
});

it('S2 S4 S9 S11 S14 S16 S22 S23 S24 S27 exposes an ordered disclosure with one control per valid link', async () => {
  const route = jest.fn();
  const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  jest.replaceProperty(I18nManager, 'isRTL', true);
  const content = (
    <>
      <KiSource sourceTitle="Study" sourceId="study" href="/study" snippet="An excerpt" />
      <KiSource sourceTitle="Methods" href="https://‧.example:443/a" />
      <KiSource sourceTitle="Blocked" href="javascript:invalid" />
    </>
  );
  const view = await renderThemed(<KiSources>{content}</KiSources>, {
    ...options,
    onNavigate: route,
  });
  const summary = () => screen.getByRole('button', { name: '2 sources' });
  expect(summary().props.accessibilityState).toMatchObject({ expanded: false });
  expect(styles(summary())).toMatchObject({ direction: 'rtl', minHeight: 44, minWidth: 44 });
  await fireEvent.press(summary());
  expect(screen.getAllByRole('link').map((link) => link.props.accessibilityLabel)).toEqual([
    'Study',
    'Methods',
  ]);
  const hostname = screen.getByText('xn--svg.example');
  expect(screen.getByText('An excerpt')).toBeOnTheScreen();
  expect(screen.queryByText('Blocked')).toBeNull();
  await fireEvent.press(screen.getByRole('link', { name: 'Study' }));
  expect(route).toHaveBeenCalledWith('/study');
  await fireEvent.press(screen.getByRole('link', { name: 'Methods' }));
  expect(openURL).toHaveBeenCalledTimes(1);
  const [dispatched] = openURL.mock.lastCall ?? [];
  expect(dispatched).toBe('https://xn--svg.example/a');
  expect(new NodeURL(dispatched ?? '').hostname).toBe(hostname.props.children);
  await fireEvent.press(summary());
  expect(screen.queryByRole('link')).toBeNull();
  await view.rerender(themed(<KiSources open>{content}</KiSources>, options));
  expect(summary().props.accessibilityState).toMatchObject({ expanded: true });
  await view.rerender(themed(<KiSources open={false}>{content}</KiSources>, options));
  expect(summary().props.accessibilityState).toMatchObject({ expanded: false });
});

it('S12 S17 S18 S19 S20 S21 S25 keeps theme-specific summary and source card paint', async () => {
  const child = <KiSource sourceTitle="Study" href="/study" />;
  const view = await renderThemed(<KiSources>{child}</KiSources>, options);
  for (const name of nativeThemeNames) {
    const theme = themeSelector(name);
    const groups = themeGroups(name, ...tags);
    for (const scheme of ['light', 'dark'] as const) {
      await view.rerender(
        themed(<KiSources>{child}</KiSources>, {
          theme: (input) => theme({ ...input, reducedMotion: true, increasedContrast: true }),
          groups,
          scheme,
        }),
      );
      const summary = screen.getByRole('button', { name: '1 source' });
      expect(styles(summary).borderRadius).toBe(
        themeGroups(name, 'ki-sources')[0]?.select({ scheme })['ki-sources-summary-radius'],
      );
      await fireEvent(summary, 'pressIn');
      expect(styles(summary).transform).toBeUndefined();
      await fireEvent.press(summary);
      expect(summary.props.accessibilityState).toMatchObject({ expanded: true });
      expect(styles(screen.getByRole('link', { name: 'Study' })).borderWidth).toBeGreaterThan(0);
      await fireEvent.press(summary);
      expect(summary.props.accessibilityState).toMatchObject({ expanded: false });
      expect(screen.getByText('1 source').props.selectable).not.toBe(true);
    }
  }
});

it('S19 shows the configured summary hover layer without opening the source list', async () => {
  await renderThemed(
    <KiSources>
      <KiSource sourceTitle="Methods" href="https://example.org" />
    </KiSources>,
    {
      ...options,
      tokens: {
        'ki-sources-summary-hover-bg': '#223344',
        'ki-sources-summary-hover-overlay': '#334455',
      },
    },
  );
  const summary = screen.getByRole('button', { name: '1 source' });
  await fireEvent(summary, 'pointerEnterCapture', { nativeEvent: { pointerType: 'mouse' } });
  expect(styles(summary).backgroundColor).toBe('#223344');
  expect(
    summary.queryAll((node) => styles(node).backgroundColor === '#334455').length,
  ).toBeGreaterThan(0);
  expect(summary.props.accessibilityState).toMatchObject({ expanded: false });
});

it('S3 previews resolved source metadata without opening the source list or a modal', async () => {
  await renderThemed(
    <>
      <KiCitation
        citationRef="methods"
        citationSources={[
          { id: 'methods', sourceTitle: 'Methods', href: 'https://example.org/study' },
        ]}
      />
      <KiSources>
        <KiSource sourceTitle="Methods" href="https://example.org/study" />
      </KiSources>
    </>,
    { groups: themeGroups('onmars', ...tags, 'ki-popover') },
  );
  const summary = screen.getByRole('button', { name: '1 source' });
  const marker = screen.getByRole('button', { name: 'Source 1: Methods' });
  expect(screen.queryAllByText('example.org', { includeHiddenElements: true })).toHaveLength(1);
  await fireEvent(marker, 'pointerEnterCapture', { nativeEvent: { pointerType: 'mouse' } });
  expect(screen.getAllByText('example.org', { includeHiddenElements: true })).toHaveLength(2);
  expect(screen.container.queryAll(({ type }) => type === 'Modal')).toHaveLength(0);
  expect(summary.props.accessibilityState).toMatchObject({ expanded: false });
});

it('S12 keeps the citation underline and open source card boundary in increased contrast', async () => {
  await renderThemed(
    <>
      <KiCitation
        citationRef="study"
        citationSources={[{ id: 'study', href: '/study', sourceTitle: 'Study' }]}
      />
      <KiSources open>
        <KiSource sourceTitle="Study" href="/study" />
      </KiSources>
    </>,
    { groups: themeGroups('onmars', ...tags, 'ki-popover'), theme: increasedTheme },
  );
  expect(screen.getByText('1')).toHaveStyle({ textDecorationLine: 'underline' });
  const style = styles(screen.getByRole('link', { name: 'Study' }));
  const page = increasedTheme().tokens['ki-surface-base'];
  expect(
    formContrast(String(style.borderColor), String(style.backgroundColor), page),
  ).toBeGreaterThanOrEqual(3);
});

it.each(
  nativeThemeNames.flatMap((name) =>
    (['light', 'dark'] as const).map((scheme) => ({ name, scheme })),
  ),
)(
  'S12 S18 centers the count and draws a strong summary edge in $name $scheme',
  async ({ name, scheme }) => {
    const theme = themeSelector(name);
    await renderThemed(
      <KiSources>
        <KiSource sourceTitle="Study" href="/study" />
      </KiSources>,
      {
        groups: themeGroups(name, ...tags),
        scheme,
        theme: (input) => theme({ ...input, increasedContrast: true }),
      },
    );
    const style = styles(screen.getByRole('button', { name: '1 source' }));
    expect(style.alignContent).toBe('center');
    expect(style.borderWidth).toBe(1);
    const base = theme({ scheme, increasedContrast: true }).tokens['ki-surface-base'];
    const fill = String(style.backgroundColor);
    for (const surface of [fill, base])
      expect(formContrast(String(style.borderColor), surface, base)).toBeGreaterThanOrEqual(4.5);
  },
);

it('S2 S11 places the numbered source at the top and keeps metadata subordinate', async () => {
  await renderThemed(
    <KiSources open>
      <KiSource sourceTitle="Study" href="https://example.org/study" snippet="Excerpt" />
    </KiSources>,
    options,
  );
  expect(styles(screen.getByRole('link', { name: 'Study' })).alignItems).toBe('flex-start');
  expect(screen.getByText('Study')).toHaveStyle({ fontWeight: 600 });
  const snippet = styles(screen.getByText('Excerpt'));
  expect(snippet.fontSize).toBe(styles(screen.getByText('example.org')).fontSize);
  expect(Number(snippet.fontSize)).toBeLessThan(Number(styles(screen.getByText('Study')).fontSize));
});
