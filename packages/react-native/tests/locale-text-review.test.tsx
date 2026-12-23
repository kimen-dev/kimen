// @spec:322-built-in-text-locales
import { afterEach, expect, it, jest } from '@jest/globals';
import { act, screen } from '@testing-library/react-native';

import { KiFilterBar } from '@kimen/react-native/ki-filter-bar';
import { KiMobileNav } from '@kimen/react-native/ki-mobile-nav';
import { KiMobileNavItem } from '@kimen/react-native/ki-mobile-nav-item';
import { KiPlan } from '@kimen/react-native/ki-plan';
import { KiRating } from '@kimen/react-native/ki-rating';
import { setLocale } from '@kimen/react-native/locale';
import { tokens as filterBar } from '@kimen/react-native/theme/onmars/ki-filter-bar';
import { tokens as mobileNav } from '@kimen/react-native/theme/onmars/ki-mobile-nav';
import { tokens as mobileNavItem } from '@kimen/react-native/theme/onmars/ki-mobile-nav-item';
import { tokens as plan } from '@kimen/react-native/theme/onmars/ki-plan';
import { tokens as rating } from '@kimen/react-native/theme/onmars/ki-rating';
import { tokens as button } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens as counter } from '@kimen/react-native/theme/onmars/ki-counter';
import { tokens as planStep } from '@kimen/react-native/theme/onmars/ki-plan-step';
import { tokens as progress } from '@kimen/react-native/theme/onmars/ki-progress';
import { renderThemed } from './support.js';

afterEach(async () => {
  await act(() => {
    setLocale(undefined);
  });
});

async function spanish() {
  await import('@kimen/react-native/locales/es');
  await act(() => {
    setLocale('es');
  });
}

const resultsOf = (results: number) => <KiFilterBar results={results} />;

it('says one result and one done step in the singular', async () => {
  await spanish();
  await renderThemed(resultsOf(1), { groups: [filterBar] });
  expect(screen.getByText('1 resultado')).toBeTruthy();
  await renderThemed(<KiPlan steps={[{ text: 'One', state: 'done' }]} />, {
    groups: [plan, planStep, button, progress],
  });
  expect(screen.getByText('1 de 1 hecho')).toBeTruthy();
});

it('says one new item in the singular', async () => {
  await spanish();
  await renderThemed(
    <KiMobileNav>
      <KiMobileNavItem href="/inbox" iconName="search" count={1}>
        Inbox
      </KiMobileNavItem>
    </KiMobileNav>,
    { groups: [mobileNav, mobileNavItem, counter] },
  );
  expect(screen.getByRole('tab').props.accessibilityValue).toEqual({ text: '1 nuevo' });
});

it('writes a rating as the device writes decimals', async () => {
  const format = jest.spyOn(Number.prototype, 'toLocaleString').mockImplementation(function (
    this: number,
  ) {
    return String(this.valueOf()).replace('.', ',');
  });
  await spanish();
  await renderThemed(<KiRating readonly label="Score" value={4.3} />, { groups: [rating] });
  expect(screen.getByRole('image', { name: 'Score, Valoración: 4,3 de 5' })).toBeTruthy();
  format.mockRestore();
});
