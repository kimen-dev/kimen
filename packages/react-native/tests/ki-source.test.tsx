// @native:ki-source
// @spec:110-ki-sources
import { increasedTheme } from './visual-contrast.fixture.js';
import { formContrast } from '../src/form-contrast.js';
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { I18nManager, Linking } from 'react-native';
import { renderThemed, styles, themed } from './support.js';
import {
  malformedSourceURLs,
  specialAuthorityURLs,
  standardSourceURLs,
} from './source-url-fixtures.js';
import { KiSource } from '@kimen/react-native/ki-source';
import {
  networkPathSource,
  numericSiblingOrigin,
  numericSiblingUrls,
} from '../../elements/browser-tests/fixtures/idna-hosts.js';
import { tokens as KiButtonTokens } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens as KiIconTokens } from '@kimen/react-native/theme/onmars/ki-icon';
import { tokens as KiIconButtonTokens } from '@kimen/react-native/theme/onmars/ki-icon-button';
import { tokens as KiSpinnerTokens } from '@kimen/react-native/theme/onmars/ki-spinner';
import { tokens as KiSourceTokens } from '@kimen/react-native/theme/onmars/ki-source';
import { tokens as KiSourcesTokens } from '@kimen/react-native/theme/onmars/ki-sources';

const options = {
  groups: [
    KiButtonTokens,
    KiIconTokens,
    KiIconButtonTokens,
    KiSpinnerTokens,
    KiSourceTokens,
    KiSourcesTokens,
  ],
};

it('S2 S4 S9 S11 S12 S14 S22 S23 S24 S25 exposes a themed logical link with a domain, snippet and native target', async () => {
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  jest.replaceProperty(I18nManager, 'isRTL', true);
  const view = await renderThemed(
    <KiSource sourceTitle={undefined} href="https://example.org/study" snippet="Methods">
      Study
    </KiSource>,
    options,
  );
  const link = screen.getByRole('link', { name: 'Study' });
  expect(screen.getByText('example.org')).toBeOnTheScreen();
  expect(screen.getByText('Methods')).toBeOnTheScreen();
  expect(link.props.focusable).toBe(true);
  expect(styles(link)).toMatchObject({ direction: 'rtl', minHeight: 44, minWidth: 44 });
  expect(styles(link).borderWidth).toBeGreaterThan(0);
  await fireEvent(link, 'accessibilityTap');
  expect(open).toHaveBeenCalledWith('https://example.org/study');
  await view.rerender(
    themed(<KiSource href="javascript:invalid" sourceTitle="Blocked" />, options),
  );
  expect(screen.queryByRole('link')).toBeNull();
  expect(screen.queryByText('Blocked')).toBeNull();
});

async function checkSourceURL(...[input, web, native]: (typeof standardSourceURLs)[number]) {
  const { URL: nativeURL } = jest.requireActual<{ URL: typeof URL }>(
    'react-native/Libraries/Blob/URL',
  );
  const originalURL = Object.getOwnPropertyDescriptor(globalThis, 'URL');
  if (!originalURL) throw new Error('Expected the Jest URL runtime');
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined).mockClear();
  Object.defineProperty(globalThis, 'URL', { configurable: true, value: nativeURL });
  try {
    const route = jest.fn<(href: string) => void>();
    await renderThemed(<KiSource sourceTitle="Article" href={input} />, {
      ...options,
      onNavigate: route,
    });

    const expected = native === undefined ? web : native;
    if (expected === null) {
      expect(screen.queryByRole('link')).toBeNull();
      expect(open).not.toHaveBeenCalled();
      return;
    }

    const link = screen.getByRole('link', { name: 'Article' });
    await fireEvent.press(link);
    if (expected === 'relative') {
      expect(route).toHaveBeenCalledWith(input);
      expect(open).not.toHaveBeenCalled();
      return;
    }

    const [href, hostname] = expected;
    const displayed = screen.getByText(hostname);
    const dispatched = open.mock.lastCall?.[0];
    expect(open).toHaveBeenCalledTimes(1);
    expect(dispatched).toBe(href);
    expect(displayed).toBeOnTheScreen();
  } finally {
    open.mockRestore();
    Object.defineProperty(globalThis, 'URL', originalURL);
  }
}

it.each(standardSourceURLs)('S2 S4 shows the hostname it dispatches for %s', checkSourceURL);
it.each(specialAuthorityURLs)('S2 S4 serializes special authority forms for %s', checkSourceURL);
it.each(malformedSourceURLs)('S2 S4 S22 excludes the malformed A-label in %s', checkSourceURL);

it('S12 keeps the source card boundary visible in increased contrast', async () => {
  await renderThemed(<KiSource sourceTitle="Study" href="/study" />, {
    ...options,
    theme: increasedTheme,
  });
  const style = styles(screen.getByRole('link', { name: 'Study' }));
  const page = increasedTheme().tokens['ki-surface-base'];
  expect(Number(style.borderWidth)).toBeGreaterThan(0);
  expect(
    formContrast(String(style.borderColor), String(style.backgroundColor), page),
  ).toBeGreaterThanOrEqual(3);
});

it.each(numericSiblingUrls)('S2 shows and dispatches the IDNA host of %s', async (input) => {
  await checkSourceURL(input, [`${numericSiblingOrigin}/x`, '123.xn--mgbh0fb.example']);
});

it('S2 S4 omits a network-path source without a native document base', async () => {
  await checkSourceURL(networkPathSource, null);
});
