// @native:ki-source
// @spec:110-ki-sources
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { I18nManager, Linking } from 'react-native';
import { renderThemed, styles, themed } from './support.js';
import { KiSource } from '@kimen/react-native/ki-source';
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
