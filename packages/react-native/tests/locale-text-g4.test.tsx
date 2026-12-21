// @native:ki-stepper
// @native:ki-table
// @native:ki-textarea
// @native:ki-time-slot-picker
// @native:ki-timeline-item
// @native:ki-tool-call
// @native:ki-transcript
// @spec:322-built-in-text-locales
import { afterEach, expect, it } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';

import { setLocale } from '@kimen/react-native/locale';
import { KiStep } from '@kimen/react-native/ki-step';
import { KiStepper } from '@kimen/react-native/ki-stepper';
import { KiTable, KiTableContent } from '@kimen/react-native/ki-table';
import type { KiTableColumn } from '@kimen/react-native/ki-table';
import { KiTextarea } from '@kimen/react-native/ki-textarea';
import { KiTimeSlotPicker } from '@kimen/react-native/ki-time-slot-picker';
import { KiTimelineItem } from '@kimen/react-native/ki-timeline-item';
import { KiToolCall } from '@kimen/react-native/ki-tool-call';
import { KiTranscript } from '@kimen/react-native/ki-transcript';
import { tokens as button } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens as copy } from '@kimen/react-native/theme/onmars/ki-copy-button';
import { tokens as form } from '@kimen/react-native/theme/onmars/ki-form';
import { tokens as icon } from '@kimen/react-native/theme/onmars/ki-icon';
import { tokens as iconButton } from '@kimen/react-native/theme/onmars/ki-icon-button';
import { tokens as input } from '@kimen/react-native/theme/onmars/ki-input';
import { tokens as spinner } from '@kimen/react-native/theme/onmars/ki-spinner';
import { tokens as step } from '@kimen/react-native/theme/onmars/ki-step';
import { tokens as stepper } from '@kimen/react-native/theme/onmars/ki-stepper';
import { tokens as table } from '@kimen/react-native/theme/onmars/ki-table';
import { tokens as textarea } from '@kimen/react-native/theme/onmars/ki-textarea';
import { tokens as slotPicker } from '@kimen/react-native/theme/onmars/ki-time-slot-picker';
import { tokens as timeline } from '@kimen/react-native/theme/onmars/ki-timeline';
import { tokens as toolCall } from '@kimen/react-native/theme/onmars/ki-tool-call';
import { tokens as transcript } from '@kimen/react-native/theme/onmars/ki-transcript';
import { renderData } from './data-support.js';
import { renderFields } from './fields-support.js';
import { renderNavigation } from './navigation-support.js';
import { renderThemed, themed } from './support.js';
import { themeGroups } from './theme-support.js';

// The Spanish pack registers when its module loads. These scenarios load it on
// demand, after the English base the library registers at start-up.
const loadSpanish = () => import('@kimen/react-native/locales/es');

afterEach(() => {
  setLocale(undefined);
});

const toolGroups = [button, icon, iconButton, spinner, toolCall];
const transcriptGroups = [transcript, input, copy, icon, button, iconButton, spinner];
const segments = [
  { start: 0, end: 4, speaker: 'Ana', text: 'Empezamos.' },
  { start: 4, end: 8, speaker: 'Leo', text: 'Seguimos.' },
];

it('S11 S2 names the status of a tool call in the page locale', async () => {
  await loadSpanish();
  setLocale('es');
  await renderThemed(<KiToolCall name="buscar_docs" status="done" />, { groups: toolGroups });
  expect(screen.getByRole('button', { name: /buscar_docs.*Hecho/u })).toBeOnTheScreen();
});

it('S11 S4 keeps an explicit status label of a tool call', async () => {
  await loadSpanish();
  setLocale('es');
  await renderThemed(<KiToolCall name="buscar_docs" status="done" doneLabel="Terminado" />, {
    groups: toolGroups,
  });
  expect(screen.getByRole('button', { name: /buscar_docs.*Terminado/u })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: /Hecho/u })).toBeNull();
});

it('S11 S9 keeps the time of the seek action of a transcript', async () => {
  await loadSpanish();
  setLocale('es');
  await renderThemed(<KiTranscript segments={segments} searchable onKiSeek={() => undefined} />, {
    groups: transcriptGroups,
  });
  expect(screen.getByRole('button', { name: 'Reproducir desde 0:04' })).toBeOnTheScreen();
  expect(screen.getByLabelText('Buscar en la transcripción')).toBeOnTheScreen();
});

it('S11 S4 keeps an explicit seek label of a transcript', async () => {
  await loadSpanish();
  setLocale('es');
  await renderThemed(
    <KiTranscript segments={segments} seekLabel="Ir a {time}" onKiSeek={() => undefined} />,
    {
      groups: transcriptGroups,
    },
  );
  expect(screen.getByRole('button', { name: 'Ir a 0:04' })).toBeOnTheScreen();
});

const columns: KiTableColumn[] = [
  { label: 'Nombre', rowHeader: true, sortKey: 'name', sortDirection: 'ascending' },
];
const rows = [{ dataKey: 'facturacion', cells: ['Facturación'] }];

it('S11 S2 names the sort direction of a table in the page locale', async () => {
  await loadSpanish();
  setLocale('es');
  await renderData(
    <KiTable>
      <KiTableContent caption="Servicios" columns={columns} rows={rows} />
    </KiTable>,
    [table],
  );
  const name = screen.getByRole('columnheader', { name: 'Nombre' });
  expect(name).toHaveAccessibilityValue({ text: 'Ascendente' });
});

it('S11 S4 keeps an explicit sort label of a table', async () => {
  await loadSpanish();
  setLocale('es');
  await renderData(
    <KiTable>
      <KiTableContent
        caption="Servicios"
        columns={columns}
        rows={rows}
        ascendingLabel="De la A a la Z"
      />
    </KiTable>,
    [table],
  );
  const name = screen.getByRole('columnheader', { name: 'Nombre' });
  expect(name).toHaveAccessibilityValue({ text: 'De la A a la Z' });
});

it('S11 S2 S9 writes the length messages of a textarea in the page locale', async () => {
  await loadSpanish();
  setLocale('es');
  await renderFields(<KiTextarea label="Notas" maxlength={3} minlength={3} />, [textarea]);
  const editor = () => screen.getByLabelText('Notas');
  await fireEvent.changeText(editor(), 'ABCD');
  expect(editor()).toHaveProp(
    'accessibilityHint',
    'Acorta el texto para ajustarlo al límite de caracteres.',
  );
  await fireEvent.changeText(editor(), 'AB');
  await fireEvent(editor(), 'blur');
  expect(editor()).toHaveProp('accessibilityHint', 'Escribe al menos 3 caracteres.');
});

it('S11 S4 S9 keeps an explicit maximum message of a textarea with its limit', async () => {
  await loadSpanish();
  setLocale('es');
  await renderFields(
    <KiTextarea label="Notas" maxlength={3} maxlengthErrorText="Máximo {max} caracteres" />,
    [textarea],
  );
  await fireEvent.changeText(screen.getByLabelText('Notas'), 'ABCD');
  expect(screen.getByLabelText('Notas')).toHaveProp('accessibilityHint', 'Máximo 3 caracteres');
});

it('S11 S6 updates a mounted textarea when the page locale changes', async () => {
  await loadSpanish();
  await renderFields(<KiTextarea label="Notas" maxlength={3} />, [textarea]);
  await fireEvent.changeText(screen.getByLabelText('Notas'), 'ABCD');
  expect(screen.getByLabelText('Notas')).toHaveProp(
    'accessibilityHint',
    'Shorten the text to fit the character limit.',
  );
  await act(() => {
    setLocale('es');
  });
  expect(screen.getByLabelText('Notas')).toHaveProp(
    'accessibilityHint',
    'Acorta el texto para ajustarlo al límite de caracteres.',
  );
});

const steps = [
  <KiStep key="cuenta" state="done" href="/cuenta">
    Cuenta
  </KiStep>,
  <KiStep key="pago" state="current" href="/pago">
    Pago
  </KiStep>,
  <KiStep key="revision">Revisión</KiStep>,
  <KiStep key="envio" state="error">
    Envío
  </KiStep>,
];

it('S11 S2 S9 names the steps and the progress of a stepper in the page locale', async () => {
  await loadSpanish();
  setLocale('es');
  await renderNavigation(
    <KiStepper label="Alta" orientation="vertical">
      {steps}
    </KiStepper>,
    [stepper, step],
  );
  expect(screen.getByRole('link', { name: 'Cuenta, Completado' })).toBeOnTheScreen();
  expect(screen.getByRole('progressbar', { name: 'Alta' }).props.accessibilityValue).toEqual({
    min: 0,
    max: 4,
    now: 2,
    text: 'Paso 2 de 4',
  });
});

it('S11 S4 keeps an explicit state label of a stepper', async () => {
  await loadSpanish();
  setLocale('es');
  await renderNavigation(
    <KiStepper label="Alta" orientation="vertical" doneLabel="Listo">
      {steps}
    </KiStepper>,
    [stepper, step],
  );
  expect(screen.getByRole('link', { name: 'Cuenta, Listo' })).toBeOnTheScreen();
});

it('S11 S2 names the confirm button of a time slot picker in the page locale', async () => {
  await loadSpanish();
  setLocale('es');
  await renderData(
    <KiTimeSlotPicker
      slots={[{ start: '2026-12-01T10:00:00+01:00', available: true }]}
      locale="es-ES"
      timeZone="Europe/Madrid"
    />,
    [slotPicker, form, ...themeGroups('onmars', 'ki-select', 'ki-segmented-control')],
  );
  expect(await screen.findByRole('button', { name: 'Confirmar' })).toBeOnTheScreen();
  expect(screen.getByText('Elige una hora')).toBeOnTheScreen();
});

it('S11 S4 keeps an explicit confirm label of a time slot picker', async () => {
  await loadSpanish();
  setLocale('es');
  await renderData(
    <KiTimeSlotPicker
      slots={[{ start: '2026-12-01T10:00:00+01:00', available: true }]}
      locale="es-ES"
      timeZone="Europe/Madrid"
      confirmLabel="Reservar"
    />,
    [slotPicker, form, ...themeGroups('onmars', 'ki-select', 'ki-segmented-control')],
  );
  expect(await screen.findByRole('button', { name: 'Reservar' })).toBeOnTheScreen();
});

it('S11 S2 names the details button of a timeline item in the page locale', async () => {
  await loadSpanish();
  setLocale('es');
  await renderData(<KiTimelineItem details="Intento 2">Despliegue</KiTimelineItem>, [timeline]);
  expect(screen.getByRole('button', { name: 'Detalles' })).toBeOnTheScreen();
});

it('S11 S4 keeps an explicit details label of a timeline item', async () => {
  await loadSpanish();
  setLocale('es');
  await renderData(
    <KiTimelineItem details="Intento 2" detailsLabel="Más información">
      Despliegue
    </KiTimelineItem>,
    [timeline],
  );
  expect(screen.getByRole('button', { name: 'Más información' })).toBeOnTheScreen();
});

it('S11 S6 updates a mounted tool call when the page locale changes', async () => {
  await loadSpanish();
  const view = await renderThemed(<KiToolCall name="buscar_docs" status="done" />, {
    groups: toolGroups,
  });
  expect(screen.getByRole('button', { name: /buscar_docs.*Done/u })).toBeOnTheScreen();
  await act(() => {
    setLocale('es');
  });
  expect(screen.getByRole('button', { name: /buscar_docs.*Hecho/u })).toBeOnTheScreen();
  await view.rerender(
    themed(<KiToolCall name="buscar_docs" status="done" />, { groups: toolGroups }),
  );
  expect(screen.getByRole('button', { name: /buscar_docs.*Hecho/u })).toBeOnTheScreen();
});
