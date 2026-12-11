// @spec:322-built-in-text-locales
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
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

// The Spanish pack registers when its module loads.
const loadSpanish = () => import('../locales/es.js');

/** One built-in string of a component and how to read it from the host. */
interface Case {
  readonly tag: string;
  /** Markup of the component, with an explicit attribute when `attributes` is set. */
  readonly markup: (attributes?: string) => string;
  /** The text a person or an assistive technology gets, read from the host. */
  readonly read: (host: HTMLElement) => string | null | undefined;
  readonly spanish: string | RegExp;
  /** An explicit attribute and the text it must win with. */
  readonly attributes: string;
  readonly explicit: string | RegExp;
}

const attribute = (selector: string, name: string) => (host: HTMLElement) =>
  host.shadowRoot?.querySelector(selector)?.getAttribute(name);

const content = (selector: string) => (host: HTMLElement) =>
  host.shadowRoot?.querySelector(selector)?.textContent.trim();

const cases: readonly Case[] = [
  {
    tag: 'ki-link',
    markup: (a = '') => `<ki-link href="/docs" external ${a}>Documentación</ki-link>`,
    read: content('.external-label'),
    spanish: '(se abre en una pestaña nueva)',
    attributes: 'external-label="(pestaña nueva)"',
    explicit: '(pestaña nueva)',
  },
  {
    tag: 'ki-meter',
    markup: (a = '') =>
      `<ki-meter label="Uso" value="50" variant="bullet" target="80" ${a}></ki-meter>`,
    read: attribute('[role="meter"]', 'aria-valuetext'),
    spanish: /Objetivo: 80/u,
    attributes: 'target-label="Meta"',
    explicit: /Meta: 80/u,
  },
  {
    tag: 'ki-mobile-nav',
    markup: (a = '') =>
      `<ki-mobile-nav ${a}><ki-mobile-nav-item href="#inicio">Inicio</ki-mobile-nav-item></ki-mobile-nav>`,
    read: attribute('nav', 'aria-label'),
    spanish: 'Principal',
    attributes: 'label="Menú"',
    explicit: 'Menú',
  },
  {
    tag: 'ki-mobile-nav-item',
    markup: (a = '') =>
      `<ki-mobile-nav><ki-mobile-nav-item href="#inicio" count="3" ${a}>Inicio</ki-mobile-nav-item></ki-mobile-nav>`,
    read: content('.count-announcement'),
    spanish: ', 3 nuevos',
    attributes: 'count-label="{count} sin leer"',
    explicit: ', 3 sin leer',
  },
  {
    tag: 'ki-notification-center',
    markup: (a = '') => `<ki-notification-center ${a}></ki-notification-center>`,
    read: content('.empty'),
    spanish: 'No hay notificaciones.',
    attributes: 'empty-label="Nada nuevo"',
    explicit: 'Nada nuevo',
  },
  {
    tag: 'ki-number-input',
    markup: (a = '') => `<ki-number-input label="Cantidad" steppers ${a}></ki-number-input>`,
    read: attribute('button[part="decrease"]', 'aria-label'),
    spanish: 'Reducir Cantidad',
    attributes: 'decrease-label="Menos {label}"',
    explicit: 'Menos Cantidad',
  },
  {
    tag: 'ki-pagination',
    markup: (a = '') => `<ki-pagination page="2" pages="5" ${a}></ki-pagination>`,
    read: attribute('nav[part="navigation"]', 'aria-label'),
    spanish: 'Paginación',
    attributes: 'label="Páginas"',
    explicit: 'Páginas',
  },
  {
    tag: 'ki-plan',
    markup: (a = '') =>
      `<ki-plan ${a}><ki-plan-step text="Revisar" state="done"></ki-plan-step></ki-plan>`,
    read: attribute('[part="status"]', 'aria-label'),
    spanish: 'Actualizaciones del plan',
    attributes: 'updates-label="Cambios"',
    explicit: 'Cambios',
  },
  {
    tag: 'ki-plan-step',
    markup: (a = '') => `<ki-plan-step text="Revisar" state="done" ${a}></ki-plan-step>`,
    read: content('[part="status"]'),
    spanish: 'Hecho',
    attributes: 'done-label="Listo"',
    explicit: 'Listo',
  },
  {
    tag: 'ki-prompt-input',
    markup: (a = '') => `<ki-prompt-input label="Mensaje" ${a}></ki-prompt-input>`,
    read: attribute('[part="send"]', 'aria-label'),
    spanish: 'Enviar',
    attributes: 'send-label="Mandar"',
    explicit: 'Mandar',
  },
  {
    tag: 'ki-rating',
    markup: (a = '') => `<ki-rating label="Nota" value="3" readonly ${a}></ki-rating>`,
    read: attribute('[part="scale"]', 'aria-label'),
    spanish: 'Valoración: 3 de 5',
    attributes: 'rated-label="Nota {value}/{max}"',
    explicit: 'Nota 3/5',
  },
  {
    tag: 'ki-reasoning',
    markup: (a = '') => `<ki-reasoning status="thinking" ${a}>Paso</ki-reasoning>`,
    read: content('.summary-label'),
    spanish: 'Pensando…',
    attributes: 'thinking-label="Razonando…"',
    explicit: 'Razonando…',
  },
  {
    tag: 'ki-rich-text-editor',
    markup: (a = '') => `<ki-rich-text-editor label="Contenido" ${a}></ki-rich-text-editor>`,
    read: attribute('button.tool', 'aria-label'),
    spanish: 'Negrita',
    attributes: 'bold-label="Fuerte"',
    explicit: 'Fuerte',
  },
  {
    tag: 'ki-search',
    markup: (a = '') => `<ki-search ${a}></ki-search>`,
    read: attribute('[role="search"]', 'aria-label'),
    spanish: 'Buscar',
    attributes: 'label="Encontrar"',
    explicit: 'Encontrar',
  },
  {
    tag: 'ki-show-more',
    markup: (a = '') => `<ki-show-more lines="2" ${a}><p>Texto largo</p></ki-show-more>`,
    read: content('[part="toggle"]'),
    spanish: 'Mostrar más',
    attributes: 'more-label="Ver más"',
    explicit: 'Ver más',
  },
  {
    tag: 'ki-sources',
    markup: (a = '') => `<ki-sources ${a}></ki-sources>`,
    read: content('[part="summary"]'),
    spanish: '0 fuentes',
    attributes: 'sources-count-label="{count} referencias"',
    explicit: '0 referencias',
  },
  {
    tag: 'ki-split-panel',
    markup: (a = '') =>
      `<ki-split-panel ${a} style="block-size: 120px"><div slot="start">Uno</div><div slot="end">Dos</div></ki-split-panel>`,
    read: attribute('[role="separator"]', 'aria-label'),
    spanish: 'Cambiar el tamaño de los paneles',
    attributes: 'handle-label="Redimensionar"',
    explicit: 'Redimensionar',
  },
  {
    tag: 'ki-stack-trace',
    markup: (a = '') =>
      `<ki-stack-trace trace="Error: fallo&#10;    at ejecutar (app.js:1:2)" ${a}></ki-stack-trace>`,
    read: attribute('section[part="trace"]', 'aria-label'),
    spanish: 'Traza de pila',
    attributes: 'label="Pila"',
    explicit: 'Pila',
  },
  {
    tag: 'ki-stat',
    markup: (a = '') =>
      `<ki-stat label="Ingresos" value="10" delta="5" delta-label="frente a ayer" ${a}></ki-stat>`,
    read: content('.summary'),
    spanish: /subida/u,
    attributes: 'up-label="al alza"',
    explicit: /al alza/u,
  },
];

function mount(html: string): HTMLElement {
  fixture.innerHTML = html;
  return fixture;
}

function host(tag: string): HTMLElement {
  const element = fixture.querySelector<HTMLElement>(tag);
  if (!element) throw new Error(`Missing ${tag}`);
  return element;
}

const matches = (expected: string | RegExp): unknown =>
  typeof expected === 'string' ? expected : expect.stringMatching(expected);

async function expectText(tag: string, read: Case['read'], expected: string | RegExp) {
  await expect.poll(() => read(host(tag))).toEqual(matches(expected));
}

it.each(cases)('S2: the page locale translates $tag', async (item) => {
  await loadSpanish();
  setLocale('es');
  mount(item.markup());
  await expectText(item.tag, item.read, item.spanish);
});

it.each(cases)('S3: the nearest language declaration translates $tag', async (item) => {
  await loadSpanish();
  mount(`<div lang="es">${item.markup()}</div>`);
  await expectText(item.tag, item.read, item.spanish);
});

it.each(cases)('S4: an explicit attribute overrides the locale in $tag', async (item) => {
  await loadSpanish();
  mount(`<div lang="es">${item.markup(item.attributes)}</div>`);
  await expectText(item.tag, item.read, item.explicit);
});
