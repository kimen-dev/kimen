// @native:ki-sources
// @spec:110-ki-sources
import { URL as NodeURL } from 'node:url';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { I18nManager, Linking } from 'react-native';
import { renderThemed, styles, themed } from './support.js';
import { malformedSourceURLs } from './source-url-fixtures.js';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { selectNativeTheme as material } from '@kimen/react-native/theme/material3';
import { KiCitation } from '@kimen/react-native/ki-citation';
import { tokens as popover } from '@kimen/react-native/theme/onmars/ki-popover';
import { KiSources } from '@kimen/react-native/ki-sources';
import { KiSource } from '@kimen/react-native/ki-source';
import { tokens as KiButtononmars } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens as KiIcononmars } from '@kimen/react-native/theme/onmars/ki-icon';
import { tokens as KiIconButtononmars } from '@kimen/react-native/theme/onmars/ki-icon-button';
import { tokens as KiSpinneronmars } from '@kimen/react-native/theme/onmars/ki-spinner';
import { tokens as KiSourcesonmars } from '@kimen/react-native/theme/onmars/ki-sources';
import { tokens as KiSourceonmars } from '@kimen/react-native/theme/onmars/ki-source';
import { tokens as KiButtonmaterial3 } from '@kimen/react-native/theme/material3/ki-button';
import { tokens as KiIconmaterial3 } from '@kimen/react-native/theme/material3/ki-icon';
import { tokens as KiIconButtonmaterial3 } from '@kimen/react-native/theme/material3/ki-icon-button';
import { tokens as KiSpinnermaterial3 } from '@kimen/react-native/theme/material3/ki-spinner';
import { tokens as KiSourcesmaterial3 } from '@kimen/react-native/theme/material3/ki-sources';
import { tokens as KiSourcematerial3 } from '@kimen/react-native/theme/material3/ki-source';

const themes = [
  [
    selectNativeTheme,
    [
      KiButtononmars,
      KiIcononmars,
      KiIconButtononmars,
      KiSpinneronmars,
      KiSourcesonmars,
      KiSourceonmars,
    ],
  ],
  [
    material,
    [
      KiButtonmaterial3,
      KiIconmaterial3,
      KiIconButtonmaterial3,
      KiSpinnermaterial3,
      KiSourcesmaterial3,
      KiSourcematerial3,
    ],
  ],
] as const;
const options = { groups: themes[0][1] };

it('S4 omits malformed A-labels from the links and source count', async () => {
  await renderThemed(
    <KiSources open>
      {malformedSourceURLs.map(([href]) => (
        <KiSource key={href} href={href} sourceTitle="Malformed" />
      ))}
      <KiSource href="https://xn--bcher-kva.round4.test/" sourceTitle="Valid source" />
    </KiSources>,
    options,
  );
  expect(screen.getAllByRole('link').map(({ props }) => props.accessibilityLabel)).toEqual([
    'Valid source',
  ]);
  expect(screen.getByRole('button', { name: '1 source' })).toBeOnTheScreen();
});

it('S2 S4 S9 S11 S14 S16 S22 S23 S24 S27 exposes an ordered disclosure with one control per valid link', async () => {
  const route = jest.fn();
  const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  jest.replaceProperty(I18nManager, 'isRTL', true);
  const content = (
    <>
      <KiSource sourceTitle="Study" sourceId="study" href="/study" snippet="An excerpt" />
      <KiSource sourceTitle="Methods" href="https://EXAMPLE.org:443/a" />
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
  const hostname = screen.getByText('example.org');
  expect(screen.getByText('An excerpt')).toBeOnTheScreen();
  expect(screen.queryByText('Blocked')).toBeNull();
  await fireEvent.press(screen.getByRole('link', { name: 'Study' }));
  expect(route).toHaveBeenCalledWith('/study');
  await fireEvent.press(screen.getByRole('link', { name: 'Methods' }));
  expect(openURL).toHaveBeenCalledTimes(1);
  const [dispatched] = openURL.mock.lastCall ?? [];
  expect(dispatched).toBe('https://example.org/a');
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
  for (const [theme, groups] of themes) {
    for (const scheme of ['light', 'dark'] as const) {
      await view.rerender(
        themed(<KiSources>{child}</KiSources>, {
          theme: (input) => theme({ ...input, reducedMotion: true, increasedContrast: true }),
          groups,
          scheme,
        }),
      );
      const summary = screen.getByRole('button', { name: '1 source' });
      expect(styles(summary).borderRadius).toBe(theme === selectNativeTheme ? 8 : 0);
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
  const [theme, groups] = themes[0];
  await renderThemed(
    <KiSources>
      <KiSource sourceTitle="Methods" href="https://example.org" />
    </KiSources>,
    {
      theme,
      groups,
      tokens: {
        'ki-sources-summary-hover-bg': '#223344',
        'ki-sources-summary-hover-overlay': '#334455',
      },
    },
  );
  const summary = screen.getByRole('button', { name: '1 source' });
  await fireEvent(summary, 'pointerEnter', { nativeEvent: { pointerType: 'mouse' } });
  expect(styles(summary).backgroundColor).toBe('#223344');
  expect(
    summary.queryAll((node) => styles(node).backgroundColor === '#334455').length,
  ).toBeGreaterThan(0);
  expect(summary.props.accessibilityState).toMatchObject({ expanded: false });
});

it('S3 previews resolved source metadata without opening the source list or a modal', async () => {
  const [theme, groups] = themes[0];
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
    { theme, groups: [...groups, popover] },
  );
  const summary = screen.getByRole('button', { name: '1 source' });
  const marker = screen.getByRole('button', { name: 'Source 1: Methods' });
  expect(screen.queryAllByText('example.org', { includeHiddenElements: true })).toHaveLength(1);
  await fireEvent(marker, 'pointerEnter', { nativeEvent: { pointerType: 'mouse' } });
  expect(screen.getAllByText('example.org', { includeHiddenElements: true })).toHaveLength(2);
  expect(screen.container.queryAll(({ type }) => type === 'Modal')).toHaveLength(0);
  expect(summary.props.accessibilityState).toMatchObject({ expanded: false });
});
