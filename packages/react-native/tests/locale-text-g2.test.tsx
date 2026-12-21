// @native:ki-context-meter
// @native:ki-conversation
// @native:ki-conversation-list
// @native:ki-copy-button
// @native:ki-date-picker
// @native:ki-fab-menu
// @native:ki-file-card
// @native:ki-filter-bar
// @native:ki-form
// @native:ki-icon-button
// @native:ki-image
// @spec:322-built-in-text-locales
import { afterEach, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { AccessibilityInfo, Platform } from 'react-native';

import { KiContextMeter } from '@kimen/react-native/ki-context-meter';
import { KiConversation } from '@kimen/react-native/ki-conversation';
import { KiConversationList } from '@kimen/react-native/ki-conversation-list';
import { KiCopyButton } from '@kimen/react-native/ki-copy-button';
import { KiDatePicker } from '@kimen/react-native/ki-date-picker';
import { KiFabMenu } from '@kimen/react-native/ki-fab-menu';
import { KiFabMenuItem } from '@kimen/react-native/ki-fab-menu-item';
import { KiFileCard } from '@kimen/react-native/ki-file-card';
import { KiFilterBar } from '@kimen/react-native/ki-filter-bar';
import { KiForm } from '@kimen/react-native/ki-form';
import { KiIconButton } from '@kimen/react-native/ki-icon-button';
import { KiImage } from '@kimen/react-native/ki-image';
import { setLocale } from '@kimen/react-native/locale';
import { tokens as calendar } from '@kimen/react-native/theme/onmars/ki-calendar';
import { tokens as button } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens as chip } from '@kimen/react-native/theme/onmars/ki-chip';
import { tokens as chipGroup } from '@kimen/react-native/theme/onmars/ki-chip-group';
import { tokens as contextMeter } from '@kimen/react-native/theme/onmars/ki-context-meter';
import { tokens as conversation } from '@kimen/react-native/theme/onmars/ki-conversation';
import { tokens as conversationList } from '@kimen/react-native/theme/onmars/ki-conversation-list';
import { tokens as date } from '@kimen/react-native/theme/onmars/ki-date-picker';
import { tokens as fileCard } from '@kimen/react-native/theme/onmars/ki-file-card';
import { tokens as filterBar } from '@kimen/react-native/theme/onmars/ki-filter-bar';
import { tokens as form } from '@kimen/react-native/theme/onmars/ki-form';
import { tokens as icon } from '@kimen/react-native/theme/onmars/ki-icon';
import { tokens as iconButton } from '@kimen/react-native/theme/onmars/ki-icon-button';
import { tokens as image } from '@kimen/react-native/theme/onmars/ki-image';
import { tokens as input } from '@kimen/react-native/theme/onmars/ki-input';
import { tokens as menu } from '@kimen/react-native/theme/onmars/ki-menu';
import { tokens as menuItem } from '@kimen/react-native/theme/onmars/ki-menu-item';
import { tokens as progress } from '@kimen/react-native/theme/onmars/ki-progress';
import { tokens as segmented } from '@kimen/react-native/theme/onmars/ki-segmented-control';
import { tokens as select } from '@kimen/react-native/theme/onmars/ki-select';
import { tokens as spinner } from '@kimen/react-native/theme/onmars/ki-spinner';
import { compositeTests } from './composite-support.js';
import { renderData } from './data-support.js';
import { renderNavigation } from './navigation-support.js';
import { renderThemed, themed } from './support.js';
import { themeGroups } from './theme-support.js';

const loadSpanish = () => import('@kimen/react-native/locales/es');

afterEach(() => {
  setLocale(undefined);
});

async function inSpanish() {
  await loadSpanish();
  setLocale('es');
}

const { renderOverlay } = compositeTests('ki-fab', 'ki-fab-menu', 'ki-fab-menu-item');

const copyGroups = themeGroups(
  'onmars',
  'ki-button',
  'ki-icon',
  'ki-icon-button',
  'ki-spinner',
  'ki-copy-button',
);
const meterGroups = [button, icon, iconButton, spinner, contextMeter];
const cardGroups = [fileCard, progress, button, iconButton, spinner];
const pickerGroups = [calendar, date, form, input];
const historyGroups = [conversationList, menu, menuItem, input];

it('S11 S2 ki-context-meter names the meter in the page locale', async () => {
  await inSpanish();
  await renderThemed(<KiContextMeter used={50} max={100} />, { groups: meterGroups });
  expect(screen.getByRole('progressbar', { name: 'Contexto usado' })).toBeOnTheScreen();
});

it('S4 ki-context-meter keeps an explicit label over the page locale', async () => {
  await inSpanish();
  await renderThemed(<KiContextMeter used={50} max={100} label="Uso" />, { groups: meterGroups });
  expect(screen.getByRole('progressbar', { name: 'Uso' })).toBeOnTheScreen();
  expect(screen.queryByRole('progressbar', { name: 'Contexto usado' })).toBeNull();
});

it('S11 S2 ki-conversation names the transcript in the page locale', async () => {
  await inSpanish();
  await renderNavigation(<KiConversation>Primera respuesta</KiConversation>, [
    conversation,
    button,
  ]);
  expect(screen.getByLabelText('Conversación')).toBeOnTheScreen();
});

it('S4 ki-conversation keeps an explicit label over the page locale', async () => {
  await inSpanish();
  await renderNavigation(<KiConversation label="Registro">Primera respuesta</KiConversation>, [
    conversation,
    button,
  ]);
  expect(screen.getByLabelText('Registro')).toBeOnTheScreen();
  expect(screen.queryByLabelText('Conversación')).toBeNull();
});

it('S11 S2 ki-conversation-list names the search field in the page locale', async () => {
  await inSpanish();
  await renderNavigation(<KiConversationList searchable />, historyGroups);
  expect(screen.getByLabelText('Buscar chats')).toBeOnTheScreen();
  expect(screen.getByText('No hay conversaciones')).toBeOnTheScreen();
});

it('S4 ki-conversation-list keeps an explicit label over the page locale', async () => {
  await inSpanish();
  await renderNavigation(
    <KiConversationList searchable searchLabel="Buscar aquí" />,
    historyGroups,
  );
  expect(screen.getByLabelText('Buscar aquí')).toBeOnTheScreen();
  expect(screen.queryByLabelText('Buscar chats')).toBeNull();
});

it('S11 S2 ki-copy-button names the icon-only action in the page locale', async () => {
  await inSpanish();
  await renderThemed(<KiCopyButton value="token" />, { groups: copyGroups });
  expect(screen.getByRole('button', { name: 'Copiar' })).toBeOnTheScreen();
});

it('S4 ki-copy-button keeps an explicit label over the page locale', async () => {
  await inSpanish();
  await renderThemed(<KiCopyButton value="token" label="Duplicar" />, { groups: copyGroups });
  expect(screen.getByRole('button', { name: 'Duplicar' })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Copiar' })).toBeNull();
});

it('S11 S2 ki-date-picker names the calendar trigger in the page locale', async () => {
  await inSpanish();
  await renderData(<KiDatePicker label="Salida" locale="en-GB" />, pickerGroups);
  expect(screen.getByRole('button', { name: 'Elegir fecha' })).toBeOnTheScreen();
});

it('S4 ki-date-picker keeps an explicit label over the page locale', async () => {
  await inSpanish();
  await renderData(
    <KiDatePicker label="Salida" locale="en-GB" chooseLabel="Escoger" />,
    pickerGroups,
  );
  expect(screen.getByRole('button', { name: 'Escoger' })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Elegir fecha' })).toBeNull();
});

it('S11 S2 ki-fab-menu names the close action in the page locale', async () => {
  await inSpanish();
  await renderOverlay(
    <KiFabMenu label="Crear">
      <KiFabMenuItem>Mensaje nuevo</KiFabMenuItem>
      <KiFabMenuItem href="/evento">Evento nuevo</KiFabMenuItem>
    </KiFabMenu>,
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Crear', expanded: false }));
  expect(screen.getByRole('button', { name: 'Cerrar el menú', expanded: true })).toBeVisible();
});

it('S4 ki-fab-menu keeps an explicit label over the page locale', async () => {
  await inSpanish();
  await renderOverlay(
    <KiFabMenu label="Crear" closeLabel="Plegar">
      <KiFabMenuItem>Mensaje nuevo</KiFabMenuItem>
      <KiFabMenuItem href="/evento">Evento nuevo</KiFabMenuItem>
    </KiFabMenu>,
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Crear', expanded: false }));
  expect(screen.getByRole('button', { name: 'Plegar', expanded: true })).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Cerrar el menú' })).toBeNull();
});

const file = { name: 'q3-runs.csv', type: 'CSV', size: 1468006, locale: 'en-US' };

it('S11 S2 ki-file-card names the removal action in the page locale', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  await inSpanish();
  await renderThemed(<KiFileCard {...file} action="remove" />, { groups: cardGroups });
  expect(screen.getByRole('button', { name: 'Quitar q3-runs.csv' })).toBeOnTheScreen();
});

it('S4 ki-file-card keeps an explicit label over the page locale', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  await inSpanish();
  await renderThemed(<KiFileCard {...file} action="remove" removeLabel="Borrar" />, {
    groups: cardGroups,
  });
  expect(screen.getByRole('button', { name: 'Borrar q3-runs.csv' })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Quitar q3-runs.csv' })).toBeNull();
});

const filters = [
  {
    key: 'city',
    label: 'Ciudad',
    multiple: true,
    options: [
      { value: 'rome', label: 'Roma' },
      { value: 'paris', label: 'París' },
    ],
  },
];
const filterGroups = [chip, chipGroup, filterBar, segmented, select];

it('S11 S2 ki-filter-bar names the search field in the page locale', async () => {
  await inSpanish();
  await renderThemed(<KiFilterBar filters={filters} />, { groups: filterGroups });
  expect(screen.getByLabelText('Buscar')).toBeOnTheScreen();
});

it('S4 ki-filter-bar keeps an explicit label over the page locale', async () => {
  await inSpanish();
  await renderThemed(<KiFilterBar filters={filters} searchLabel="Hallar" />, {
    groups: filterGroups,
  });
  expect(screen.getByLabelText('Hallar')).toBeOnTheScreen();
  expect(screen.queryByLabelText('Buscar')).toBeNull();
});

it('S11 S2 ki-form names the submit action in the page locale', async () => {
  await inSpanish();
  await renderThemed(<KiForm>Datos</KiForm>, { groups: [form, select] });
  expect(screen.getByRole('button', { name: 'Enviar' })).toBeOnTheScreen();
});

it('S4 ki-form keeps an explicit label over the page locale', async () => {
  await inSpanish();
  await renderThemed(<KiForm submitLabel="Mandar">Datos</KiForm>, { groups: [form, select] });
  expect(screen.getByRole('button', { name: 'Mandar' })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Enviar' })).toBeNull();
});

async function loadingAnnouncements(loadingLabel?: string) {
  jest.replaceProperty(Platform, 'OS', 'android');
  const spoken = jest
    .spyOn(AccessibilityInfo, 'announceForAccessibility')
    .mockImplementation(() => undefined);
  // An earlier test may have spied the same method: count this render only.
  spoken.mockClear();
  const control = (loading: boolean) => (
    <KiIconButton
      label="Actualizar"
      {...(loadingLabel === undefined ? {} : { loadingLabel })}
      loading={loading}
    />
  );
  const view = await renderThemed(control(false));
  await view.rerender(themed(control(true)));
  return spoken.mock.calls;
}

it('S11 S2 ki-icon-button announces loading in the page locale', async () => {
  await inSpanish();
  expect(await loadingAnnouncements()).toEqual([['Cargando']]);
});

it('S4 ki-icon-button keeps an explicit loading label over the page locale', async () => {
  await inSpanish();
  expect(await loadingAnnouncements('Espera')).toEqual([['Espera']]);
});

it('S11 S2 ki-image names the unavailable image in the page locale', async () => {
  await inSpanish();
  await renderThemed(<KiImage src={'java\tscript:bad'} alt="Mapa" />, { groups: [image] });
  expect(screen.getByLabelText('Imagen no disponible: Mapa')).toBeOnTheScreen();
});

it('S4 ki-image keeps an explicit label over the page locale', async () => {
  await inSpanish();
  await renderThemed(<KiImage src={'java\tscript:bad'} alt="Mapa" fallbackLabel="Sin imagen" />, {
    groups: [image],
  });
  expect(screen.getByLabelText('Sin imagen: Mapa')).toBeOnTheScreen();
  expect(screen.queryByLabelText('Imagen no disponible: Mapa')).toBeNull();
});
