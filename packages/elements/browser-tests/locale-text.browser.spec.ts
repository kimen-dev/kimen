// @spec:322-built-in-text-locales
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { setLocale } from '../locales/index.js';
import { defineAllComponents } from './all-components';

const fixture = document.createElement('main');
const style = document.createElement('style');

beforeAll(() => {
  defineAllComponents();
  style.textContent = tokensCss;
  document.head.append(style);
  document.body.append(fixture);
});

afterEach(() => {
  setLocale(undefined);
  fixture.replaceChildren();
});

afterAll(() => {
  fixture.remove();
  style.remove();
});

// The Spanish pack registers when its module loads. The first two scenarios
// run before anything loads it, and a later one loads it on demand.
const loadSpanish = () => import('../locales/es.js');

type TestDialog = HTMLElement & { show: () => Promise<void> };

function mount(html: string): HTMLElement {
  fixture.innerHTML = html;
  return fixture;
}

async function openDialog(root: HTMLElement): Promise<TestDialog> {
  const dialog = root.querySelector<TestDialog>('ki-dialog');
  if (!dialog) throw new Error('Missing ki-dialog');
  await dialog.show();
  await expect.element(page.getByRole('dialog', { name: 'Evento' })).toBeVisible();
  return dialog;
}

const dialogHtml = (lang?: string) =>
  `<div${lang === undefined ? '' : ` lang="${lang}"`}><ki-dialog heading="Evento" fullscreen="always"><p>Cuerpo</p></ki-dialog></div>`;

const closeButton = (name: string) => page.getByRole('button', { name, exact: true });

it('S1: built-in text is English by default', async () => {
  await openDialog(mount(dialogHtml()));
  await expect.element(closeButton('Close')).toBeVisible();
});

it('S7: a pack that loads after first render updates mounted components', async () => {
  setLocale('es');
  await openDialog(mount(dialogHtml()));
  await expect.element(closeButton('Close')).toBeVisible();
  await loadSpanish();
  await expect.element(closeButton('Cerrar')).toBeVisible();
});

it('S2: the page locale translates the built-in text', async () => {
  await loadSpanish();
  setLocale('es');
  await openDialog(mount(dialogHtml()));
  await expect.element(closeButton('Cerrar')).toBeVisible();
});

it('S3: the nearest language declaration picks the pack', async () => {
  await loadSpanish();
  mount('<div lang="es"><ki-code-block language="ts">const a = 1;</ki-code-block></div>');
  await expect.element(page.getByRole('button', { name: 'Copiar código' })).toBeVisible();
});

it('S4: an explicit label overrides the locale', async () => {
  await loadSpanish();
  mount('<div lang="es"><ki-toast dismiss-label="Quitar" duration="0">Guardado</ki-toast></div>');
  await expect.element(page.getByRole('button', { name: 'Quitar', exact: true })).toBeVisible();
  expect(page.getByRole('button', { name: 'Descartar', exact: true }).query()).toBeNull();
});

it.each([
  ['es-ES', 'Cerrar'],
  ['es-419', 'Cerrar'],
  ['fr', 'Close'],
])('S5: lang %s names the close button %s', async (lang, name) => {
  await loadSpanish();
  await openDialog(mount(dialogHtml(lang)));
  await expect.element(closeButton(name)).toBeVisible();
});

it('S6: changing the page locale updates components already on the page', async () => {
  await loadSpanish();
  mount('<ki-code-block language="ts">const a = 1;</ki-code-block>');
  await expect.element(page.getByRole('button', { name: 'Copy code' })).toBeVisible();
  const block = fixture.querySelector('ki-code-block');
  setLocale('es');
  await expect.element(page.getByRole('button', { name: 'Copiar código' })).toBeVisible();
  expect(fixture.querySelector('ki-code-block')).toBe(block);
});

it('S8: a nearer language declaration wins over the page locale', async () => {
  await loadSpanish();
  setLocale('es');
  mount('<div lang="en"><ki-code-block language="ts">const a = 1;</ki-code-block></div>');
  await expect.element(page.getByRole('button', { name: 'Copy code' })).toBeVisible();
});

it('S9: text with a placeholder keeps its values', async () => {
  await loadSpanish();
  mount(`<div lang="es"><ki-table selectable><table><caption>Servicios</caption>
    <thead><tr><th scope="col">Nombre</th></tr></thead>
    <tbody><tr data-key="ana"><th scope="row">Ana</th></tr></tbody></table></ki-table></div>`);
  await expect
    .element(page.getByRole('checkbox', { name: 'Seleccionar Ana', exact: true }))
    .toBeVisible();
  await expect
    .element(page.getByRole('checkbox', { name: 'Seleccionar todas las filas', exact: true }))
    .toBeVisible();
});

it('S9: a data table keeps the numbers of its result count', async () => {
  await loadSpanish();
  mount(
    '<div lang="es"><ki-data-table caption="Despliegues" page-size="10"></ki-data-table></div>',
  );
  const table = fixture.querySelector<HTMLElement>('ki-data-table');
  Object.assign(table ?? {}, {
    columns: [{ key: 'name', label: 'Servicio' }],
    rows: [
      { id: 'a', name: 'Facturación' },
      { id: 'b', name: 'Búsqueda' },
    ],
  });
  await expect.element(page.getByText('Mostrando 1–2 de 2')).toBeVisible();
  await expect.element(page.getByRole('searchbox', { name: 'Buscar registros' })).toBeVisible();
});

it('S10: the application shell and sidebar speak Spanish', async () => {
  await loadSpanish();
  mount(`<div lang="es"><ki-app-shell collapse-at="200px" style="inline-size: 900px">
    <ki-sidebar slot="nav" collapsible>
      <ki-sidebar-item href="#inicio" count="3" current>Inicio</ki-sidebar-item>
    </ki-sidebar>
    <main><h1>Panel</h1></main>
    <aside slot="aside"><p>Notas</p></aside>
  </ki-app-shell></div>`);
  await expect
    .element(page.getByRole('link', { name: 'Saltar al contenido principal', exact: true }))
    .toBeInTheDocument();
  await expect
    .element(page.getByRole('button', { name: 'Contraer la barra lateral', exact: true }))
    .toBeVisible();
  await expect
    .element(page.getByRole('navigation', { name: 'Principal', exact: true }))
    .toBeVisible();
  await expect
    .element(page.getByRole('complementary', { name: 'Contenido relacionado', exact: true }))
    .toBeInTheDocument();
  await expect
    .element(page.getByRole('link', { name: 'Inicio, 3 nuevos', exact: true }))
    .toBeVisible();
});
