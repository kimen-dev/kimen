// @spec:322-built-in-text-locales
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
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

// The Spanish pack registers when its module loads. Every scenario here
// loads it on demand, after the English default was already the fallback.
const loadSpanish = () => import('../locales/es.js');

// One case per component of the first group: the markup (`x` lands on the
// element under test as an extra attribute), an optional step that follows the
// first render, what Spanish shows, and what an explicit label shows instead.
interface Case {
  tag: string;
  html: (x: string) => string;
  act?: (root: HTMLElement) => Promise<void> | void;
  spanish: () => Promise<void>;
  custom: string;
  explicit: () => Promise<void>;
  absent: () => Element | null;
}

const rows = [
  { period: 'Lun', value: 4 },
  { period: 'Mar', value: 7 },
];

const wav = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';

const button = (name: string) => page.getByRole('button', { name, exact: true });

const cases: Case[] = [
  {
    tag: 'ki-ai-label',
    html: (x) => `<ki-ai-label explanation="Resumen del origen" ${x}></ki-ai-label>`,
    spanish: () =>
      expect.element(button('Generado por IA: acerca de este contenido')).toBeVisible(),
    custom: 'trigger-label="Origen del texto"',
    explicit: () => expect.element(button('Origen del texto')).toBeVisible(),
    absent: () => button('Generado por IA: acerca de este contenido').query(),
  },
  {
    tag: 'ki-artifact',
    html: (x) =>
      `<ki-artifact heading="Lanzamiento" kind="html" version="3" versions="3" srcdoc="&lt;h1&gt;Hola&lt;/h1&gt;" ${x}></ki-artifact>`,
    spanish: () => expect.element(page.getByText('Versión 3 de 3', { exact: true })).toBeVisible(),
    custom: 'version-label="v{version}/{versions}"',
    explicit: () => expect.element(page.getByText('v3/3', { exact: true })).toBeVisible(),
    absent: () => page.getByText('Versión 3 de 3', { exact: true }).query(),
  },
  {
    tag: 'ki-audio',
    html: (x) => `<ki-audio src="${wav}" title="Entrevista" ${x}></ki-audio>`,
    spanish: () => expect.element(button('Reproducir')).toBeVisible(),
    custom: 'play-label="Escuchar"',
    explicit: () => expect.element(button('Escuchar')).toBeVisible(),
    absent: () => button('Reproducir').query(),
  },
  {
    tag: 'ki-board',
    html: (x) => `<ki-board ${x}>
      <ki-board-column column-id="todo" label="Pendiente">
        <ki-board-card card-id="plan" heading="Planificar"></ki-board-card>
      </ki-board-column>
    </ki-board>`,
    spanish: () =>
      expect.element(page.getByRole('region', { name: 'Tablero', exact: true })).toBeVisible(),
    custom: 'label="Sprint"',
    explicit: () =>
      expect.element(page.getByRole('region', { name: 'Sprint', exact: true })).toBeVisible(),
    absent: () => page.getByRole('region', { name: 'Tablero', exact: true }).query(),
  },
  {
    tag: 'ki-board-card',
    html: (x) => `<ki-board><ki-board-column column-id="todo" label="Pendiente">
      <ki-board-card card-id="plan" heading="Planificar" ${x}></ki-board-card>
    </ki-board-column></ki-board>`,
    spanish: () => expect.element(button('Mover Planificar')).toBeVisible(),
    custom: 'move-label="Cambiar {card}"',
    explicit: () => expect.element(button('Cambiar Planificar')).toBeVisible(),
    absent: () => button('Mover Planificar').query(),
  },
  {
    tag: 'ki-board-column',
    html: (x) => `<ki-board><ki-board-column column-id="todo" label="Pendiente" ${x}>
      <ki-board-card card-id="a" heading="Uno"></ki-board-card>
      <ki-board-card card-id="b" heading="Dos"></ki-board-card>
    </ki-board-column></ki-board>`,
    spanish: () => expect.element(page.getByText('2 tarjetas', { exact: true })).toBeVisible(),
    custom: 'count-label="{count} elementos"',
    explicit: () => expect.element(page.getByText('2 elementos', { exact: true })).toBeVisible(),
    absent: () => page.getByText('2 tarjetas', { exact: true }).query(),
  },
  {
    tag: 'ki-breadcrumb',
    html: (x) => `<ki-breadcrumb ${x}>
      <ki-breadcrumb-item href="#inicio">Inicio</ki-breadcrumb-item>
      <ki-breadcrumb-item current>Ajustes</ki-breadcrumb-item>
    </ki-breadcrumb>`,
    spanish: () =>
      expect
        .element(page.getByRole('navigation', { name: 'Ruta de navegación', exact: true }))
        .toBeVisible(),
    custom: 'label="Migas de pan"',
    explicit: () =>
      expect
        .element(page.getByRole('navigation', { name: 'Migas de pan', exact: true }))
        .toBeVisible(),
    absent: () => page.getByRole('navigation', { name: 'Ruta de navegación', exact: true }).query(),
  },
  {
    tag: 'ki-button',
    html: (x) => `<ki-button loading ${x}>Guardar</ki-button>`,
    spanish: () => expect.element(page.getByText('Cargando', { exact: true })).toBeInTheDocument(),
    custom: 'loading-label="Guardando"',
    explicit: () =>
      expect.element(page.getByText('Guardando', { exact: true })).toBeInTheDocument(),
    absent: () => page.getByText('Cargando', { exact: true }).query(),
  },
  {
    tag: 'ki-calendar',
    html: (x) => `<ki-calendar date="2026-11-18" view="month" locale="es-ES" ${x}></ki-calendar>`,
    spanish: () => expect.element(button('Hoy')).toBeVisible(),
    custom: 'today-label="Ahora"',
    explicit: () => expect.element(button('Ahora')).toBeVisible(),
    absent: () => button('Hoy').query(),
  },
  {
    tag: 'ki-carousel',
    html: (x) => `<ki-carousel label="Novedades" ${x}>
      <ki-carousel-item>Primera</ki-carousel-item>
      <ki-carousel-item>Segunda</ki-carousel-item>
    </ki-carousel>`,
    spanish: () => expect.element(button('Diapositiva siguiente')).toBeVisible(),
    custom: 'next-label="Avanzar"',
    explicit: () => expect.element(button('Avanzar')).toBeVisible(),
    absent: () => button('Diapositiva siguiente').query(),
  },
  {
    tag: 'ki-chart',
    html: (x) =>
      `<ki-chart type="bar" heading="Ventas" description="Ventas por día" ${x}></ki-chart>`,
    act: (root) => {
      const chart = root.querySelector('ki-chart');
      if (!chart) throw new Error('Missing ki-chart');
      Object.assign(chart, {
        data: { rows },
        x: { field: 'period', type: 'ordinal' },
        y: { field: 'value', type: 'quantitative' },
      });
    },
    spanish: () => expect.element(button('Ver datos')).toBeVisible(),
    custom: 'view-data-label="Mostrar tabla"',
    explicit: () => expect.element(button('Mostrar tabla')).toBeVisible(),
    absent: () => button('Ver datos').query(),
  },
  {
    tag: 'ki-checkpoint',
    html: (x) =>
      `<ki-checkpoint checkpoint-id="c42" label="Antes de editar" time="14:02" restorable ${x}></ki-checkpoint>`,
    spanish: () => expect.element(button('Restaurar')).toBeVisible(),
    custom: 'restore-label="Volver aquí"',
    explicit: () => expect.element(button('Volver aquí')).toBeVisible(),
    absent: () => button('Restaurar').query(),
  },
  {
    tag: 'ki-chip',
    html: (x) => `<ki-chip type="input" removable ${x}>Diseño</ki-chip>`,
    spanish: () => expect.element(button('Quitar Diseño')).toBeVisible(),
    custom: 'remove-label="Eliminar"',
    explicit: () => expect.element(button('Eliminar Diseño')).toBeVisible(),
    absent: () => button('Quitar Diseño').query(),
  },
  {
    tag: 'ki-chip-group',
    html: (x) => `<ki-chip-group label="Equipo" reorderable ${x}>
      <ki-chip value="design">Diseño</ki-chip>
      <ki-chip value="eng">Ingeniería</ki-chip>
    </ki-chip-group>`,
    act: async () => {
      const chip = button('Diseño');
      await expect.element(chip).toBeVisible();
      (chip.element() as HTMLElement).focus();
      await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}');
    },
    spanish: () =>
      expect
        .element(page.getByRole('status'))
        .toHaveTextContent('Diseño movido a la posición 2 de 2.'),
    custom: 'reorder-announcement="{label}: ahora {position}/{total}"',
    explicit: () => expect.element(page.getByRole('status')).toHaveTextContent('Diseño: ahora 2/2'),
    absent: () => page.getByText('movido a la posición', { exact: false }).query(),
  },
  {
    tag: 'ki-citation',
    html: (x) => `<p>Estudio<ki-citation ref="methods" ${x}></ki-citation>.</p>
      <ki-sources>
        <ki-source id="methods" href="https://example.org/methods" title="Métodos"></ki-source>
      </ki-sources>`,
    spanish: () =>
      expect
        .element(page.getByRole('link', { name: 'Fuente 1: Métodos', exact: true }))
        .toBeVisible(),
    custom: 'label-template="Referencia {number}: {title}"',
    explicit: () =>
      expect
        .element(page.getByRole('link', { name: 'Referencia 1: Métodos', exact: true }))
        .toBeVisible(),
    absent: () => page.getByRole('link', { name: 'Fuente 1: Métodos', exact: true }).query(),
  },
  {
    tag: 'ki-color-picker',
    html: (x) => `<ki-color-picker inline label="Acento" value="#bc4c26" ${x}></ki-color-picker>`,
    spanish: () =>
      expect.element(page.getByRole('slider', { name: 'Tono', exact: true })).toBeVisible(),
    custom: 'hue-label="Matiz"',
    explicit: () =>
      expect.element(page.getByRole('slider', { name: 'Matiz', exact: true })).toBeVisible(),
    absent: () => page.getByRole('slider', { name: 'Tono', exact: true }).query(),
  },
  {
    tag: 'ki-combobox',
    html: (x) => `<ki-combobox label="Fruta" ${x}>
      <ki-option value="a">Manzana</ki-option>
      <ki-option value="b">Pera</ki-option>
    </ki-combobox>`,
    act: async () => {
      const combo = page.getByRole('combobox', { name: 'Fruta' });
      await expect.element(combo).toBeVisible();
      await combo.fill('zzz');
    },
    spanish: () =>
      expect.element(page.getByRole('option', { name: 'Sin resultados' })).toBeVisible(),
    custom: 'empty-label="Nada que mostrar"',
    explicit: () =>
      expect.element(page.getByRole('option', { name: 'Nada que mostrar' })).toBeVisible(),
    absent: () => page.getByRole('option', { name: 'Sin resultados' }).query(),
  },
  {
    tag: 'ki-command-palette',
    html: (x) => `<ki-command-palette ${x}>
      <ki-command value="overview" group="Ir a">Resumen</ki-command>
    </ki-command-palette>`,
    act: (root) => {
      const palette = root.querySelector('ki-command-palette');
      if (!palette) throw new Error('Missing ki-command-palette');
      palette.open = true;
    },
    spanish: () =>
      expect
        .element(page.getByRole('dialog', { name: 'Paleta de comandos', exact: true }))
        .toBeVisible(),
    custom: 'heading="Acciones"',
    explicit: () =>
      expect.element(page.getByRole('dialog', { name: 'Acciones', exact: true })).toBeVisible(),
    absent: () => page.getByRole('dialog', { name: 'Paleta de comandos', exact: true }).query(),
  },
  {
    tag: 'ki-confirmation',
    html: (x) =>
      `<ki-confirmation heading="¿Enviar el correo?" action="send_email" approve-label="Enviar" deny-label="Guardar borrador" state="approved" ${x}></ki-confirmation>`,
    spanish: () => expect.element(page.getByText('Aprobado', { exact: true })).toBeVisible(),
    custom: 'approved-label="Hecho"',
    explicit: () => expect.element(page.getByText('Hecho', { exact: true })).toBeVisible(),
    absent: () => page.getByText('Aprobado', { exact: true }).query(),
  },
];

async function mount(html: string, act: Case['act']): Promise<void> {
  fixture.innerHTML = html;
  await act?.(fixture);
}

it.each(cases)('S2: $tag reads the page locale', async ({ html, act, spanish }) => {
  await loadSpanish();
  setLocale('es');
  await mount(html(''), act);
  await spanish();
});

it.each(cases)('S3: $tag reads the nearest language', async ({ html, act, spanish }) => {
  await loadSpanish();
  await mount(`<div lang="es">${html('')}</div>`, act);
  await spanish();
});

it.each(cases)(
  'S4: $tag keeps an explicit label over the locale',
  async ({ html, act, custom, explicit, absent }) => {
    await loadSpanish();
    await mount(`<div lang="es">${html(custom)}</div>`, act);
    await explicit();
    expect(absent()).toBeNull();
  },
);
