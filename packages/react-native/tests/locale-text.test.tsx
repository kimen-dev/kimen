// @native:ki-alert
// @spec:322-built-in-text-locales
import { afterEach, expect, it } from '@jest/globals';
import { act } from '@testing-library/react-native';

import { KiAlert } from '@kimen/react-native/ki-alert';
import { getLocale, setLocale } from '@kimen/react-native/locale';
import { action, overlayTests } from './overlay-support.js';

const { overlayTheme, renderOverlay } = overlayTests('ki-alert');

// The Spanish pack registers when its module loads: S1 runs first, before
// anything loads it, and the scenarios after it load it on demand.
const loadSpanish = () => import('@kimen/react-native/locales/es');

afterEach(() => {
  setLocale(undefined);
});

it('S1 names the dismiss button in English by default', async () => {
  await renderOverlay(<KiAlert dismissible>Storage is almost full.</KiAlert>);
  expect(action('Dismiss')).toBeOnTheScreen();
});

it('S7 updates a mounted alert when the pack loads after first render', async () => {
  setLocale('es');
  await renderOverlay(<KiAlert dismissible>Storage is almost full.</KiAlert>);
  expect(action('Dismiss')).toBeOnTheScreen();
  await act(async () => {
    await loadSpanish();
  });
  expect(action('Descartar')).toBeOnTheScreen();
});

it('S11 S2 names the dismiss button in the page locale', async () => {
  await loadSpanish();
  setLocale('es');
  expect(getLocale()).toBe('es');
  await renderOverlay(<KiAlert dismissible>Almacenamiento casi lleno.</KiAlert>);
  expect(action('Descartar')).toBeOnTheScreen();
});

it('S4 keeps an explicit label over the page locale', async () => {
  await loadSpanish();
  setLocale('es');
  await renderOverlay(
    <KiAlert dismissible dismissLabel="Quitar">
      Almacenamiento casi lleno.
    </KiAlert>,
  );
  expect(action('Quitar')).toBeOnTheScreen();
});

it('S6 updates a mounted alert when the page locale changes', async () => {
  await loadSpanish();
  const view = await renderOverlay(<KiAlert dismissible>Almacenamiento casi lleno.</KiAlert>);
  expect(action('Dismiss')).toBeOnTheScreen();
  await act(() => {
    setLocale('es');
  });
  expect(action('Descartar')).toBeOnTheScreen();
  await view.rerender(overlayTheme(<KiAlert dismissible>Almacenamiento casi lleno.</KiAlert>));
  expect(action('Descartar')).toBeOnTheScreen();
});
