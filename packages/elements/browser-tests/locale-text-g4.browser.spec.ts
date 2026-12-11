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

// The Spanish pack registers when its module loads. These scenarios load it on
// demand, after the English base the library registers at start-up.
const loadSpanish = () => import('../locales/es.js');

type Loose = HTMLElement & Record<string, unknown>;

/**
 * Every visible or accessible string under `node`: text, and the naming
 * attributes of the element and of every component rendered inside it, through
 * shadow roots.
 */
function texts(node: Node, out: string[] = []): string[] {
  if (node instanceof Text) {
    const text = node.data.trim();
    if (text) out.push(text);
  }
  if (node instanceof Element) {
    for (const name of ['aria-label', 'label', 'placeholder', 'title']) {
      const value = node.getAttribute(name);
      if (value) out.push(value);
    }
    for (const child of node.shadowRoot?.childNodes ?? []) texts(child, out);
  }
  for (const child of node.childNodes) texts(child, out);
  return out;
}

interface Case {
  /** The component under test. */
  readonly tag: string;
  /** Its markup; `attrs` carries an explicit label for the override scenario. */
  readonly markup: (attrs: string) => string;
  /** Work a fixture needs once the components are defined. */
  readonly setup?: (element: Loose) => void;
  /** A built-in Spanish string the component writes. */
  readonly spanish: string;
  /** More Spanish text, with its placeholders filled in (S9). */
  readonly also?: readonly string[];
  /** An explicit label attribute and the text it must put in place of `spanish`. */
  readonly attr: string;
  readonly custom: string;
}

const cases: readonly Case[] = [
  {
    tag: 'ki-terminal',
    markup: (attrs) =>
      `<ki-terminal command="pnpm test" status="success" exit-code="0" ${attrs}></ki-terminal>`,
    spanish: 'Salida',
    also: ['Copiar comando'],
    attr: 'output-label="Resultado"',
    custom: 'Resultado',
  },
  {
    tag: 'ki-test-results',
    markup: (attrs) => `<ki-test-results ${attrs}></ki-test-results>`,
    spanish: 'Ejecución de pruebas',
    also: ['No hay pruebas que coincidan'],
    attr: 'heading="Informe"',
    custom: 'Informe',
  },
  {
    tag: 'ki-time-input',
    markup: (attrs) => `<ki-time-input label="Hora" ${attrs}></ki-time-input>`,
    spanish: 'Elegir hora',
    also: ['Horas sugeridas'],
    attr: 'picker-label="Abrir"',
    custom: 'Abrir',
  },
  {
    tag: 'ki-time-slot-picker',
    markup: (attrs) => `<ki-time-slot-picker ${attrs}></ki-time-slot-picker>`,
    spanish: 'Confirmar',
    also: ['Elige una hora'],
    attr: 'confirm-label="Reservar"',
    custom: 'Reservar',
  },
  {
    tag: 'ki-timeline-item',
    markup: (attrs) =>
      `<ki-timeline label="Actividad"><ki-timeline-item ${attrs}><span>Despliegue</span><p slot="details">Registro</p></ki-timeline-item></ki-timeline>`,
    spanish: 'Detalles',
    attr: 'details-label="Más"',
    custom: 'Más',
  },
  {
    tag: 'ki-stepper',
    markup: (attrs) =>
      `<ki-stepper label="Alta" ${attrs}><ki-step state="done">Datos</ki-step><ki-step state="current">Pago</ki-step></ki-stepper>`,
    spanish: 'Paso 2 de 2',
    attr: 'summary-label="Etapa {current} de {total}"',
    custom: 'Etapa 2 de 2',
  },
  {
    tag: 'ki-toc',
    markup: (attrs) =>
      `<ki-toc for="guia" ${attrs}></ki-toc><article id="guia"><h2 id="uno">Instalación</h2><h2 id="dos">Uso</h2></article>`,
    spanish: 'En esta página',
    attr: 'label="Contenido"',
    custom: 'Contenido',
  },
  {
    tag: 'ki-tool-call',
    markup: (attrs) => `<ki-tool-call name="buscar" status="done" ${attrs}></ki-tool-call>`,
    spanish: 'Hecho',
    attr: 'done-label="Terminado"',
    custom: 'Terminado',
  },
  {
    tag: 'ki-top-nav',
    markup: (attrs) =>
      `<ki-top-nav ${attrs}><span slot="brand">Kimen</span><a href="#inicio">Inicio</a></ki-top-nav>`,
    spanish: 'Principal',
    attr: 'label="Secciones"',
    custom: 'Secciones',
  },
  {
    tag: 'ki-tour',
    markup: (attrs) =>
      `<button type="button" id="crear">Crear</button><button type="button" id="importar">Importar</button><ki-tour ${attrs}></ki-tour>`,
    setup: (tour) => {
      tour.steps = [
        { target: 'crear', heading: 'Crear', body: 'Empieza una ejecución.' },
        { target: 'importar', heading: 'Importar', body: 'Elige un CSV.' },
      ];
      tour.open = true;
    },
    spanish: 'Siguiente',
    also: ['Paso 1 de 2'],
    attr: 'next-label="Continuar"',
    custom: 'Continuar',
  },
  {
    tag: 'ki-transcript',
    markup: (attrs) => `<ki-transcript ${attrs}></ki-transcript>`,
    spanish: 'Transcripción',
    also: ['No hay transcripción disponible'],
    attr: 'heading="Subtítulos"',
    custom: 'Subtítulos',
  },
  {
    tag: 'ki-tree',
    markup: (attrs) => `<ki-tree ${attrs}><ki-tree-item>Tokens</ki-tree-item></ki-tree>`,
    spanish: 'Árbol',
    attr: 'label="Archivos"',
    custom: 'Archivos',
  },
  {
    tag: 'ki-tree-item',
    markup: (attrs) =>
      `<ki-tree><ki-tree-item lazy expanded ${attrs}>Tokens</ki-tree-item></ki-tree>`,
    spanish: 'Cargando',
    attr: 'loading-label="Espera"',
    custom: 'Espera',
  },
  {
    tag: 'ki-user-menu',
    markup: (attrs) => `<ki-user-menu name="Ana" theme="system" ${attrs}></ki-user-menu>`,
    spanish: 'Cerrar sesión',
    also: ['Cuenta: Ana, A', 'Tema', 'Oscuro'],
    attr: 'sign-out-label="Salir"',
    custom: 'Salir',
  },
  {
    tag: 'ki-voice-input',
    markup: (attrs) => `<ki-voice-input ${attrs}></ki-voice-input>`,
    spanish: 'Iniciar el dictado',
    attr: 'start-label="Hablar"',
    custom: 'Hablar',
  },
  {
    tag: 'ki-wizard',
    markup: (attrs) =>
      `<ki-wizard ${attrs}><ki-wizard-step step-id="cuenta" label="Cuenta"></ki-wizard-step><ki-wizard-step step-id="pago" label="Pago"></ki-wizard-step></ki-wizard>`,
    spanish: 'Siguiente',
    also: ['Paso 1 de 2'],
    attr: 'next-label="Continuar"',
    custom: 'Continuar',
  },
  {
    tag: 'ki-wizard-step',
    markup: (attrs) => `<ki-wizard-step step-id="datos" label="Datos" ${attrs}></ki-wizard-step>`,
    setup: (step) => {
      step.schema = {
        type: 'object',
        properties: { rol: { type: 'string', title: 'Rol', enum: ['a', 'b', 'c', 'd'] } },
      };
    },
    spanish: 'Elegir',
    attr: 'choose-label="Seleccione"',
    custom: 'Seleccione',
  },
  {
    tag: 'ki-workflow',
    markup: (attrs) =>
      `<ki-workflow ${attrs}><ki-workflow-node step-id="inicio" type="Trigger" heading="Inicio"></ki-workflow-node></ki-workflow>`,
    spanish: 'Mostrar la lista',
    also: ['Acercar', 'Alejar', 'Ajustar a la vista'],
    attr: 'list-label="Ver lista"',
    custom: 'Ver lista',
  },
  {
    tag: 'ki-workflow-node',
    markup: (attrs) =>
      `<ki-workflow-node step-id="inicio" heading="Inicio" status="done" ${attrs}></ki-workflow-node>`,
    spanish: 'Hecho',
    attr: 'done-label="Terminado"',
    custom: 'Terminado',
  },
  {
    tag: 'ki-writing-assistant',
    markup: (attrs) => `<ki-writing-assistant ${attrs}></ki-writing-assistant>`,
    spanish: 'Asistente de escritura',
    attr: 'menu-label="Redactor"',
    custom: 'Redactor',
  },
];

function mount(markup: string, tag: string, setup?: Case['setup']): Loose {
  fixture.innerHTML = markup;
  const element = fixture.querySelector<Loose>(tag);
  if (!element) throw new Error(`Missing ${tag}`);
  setup?.(element);
  return element;
}

const inSpanish = (markup: string) => `<div lang="es">${markup}</div>`;

it.each(cases)('S3: $tag takes its built-in text from the nearest lang', async (c) => {
  await loadSpanish();
  const element = mount(inSpanish(c.markup('')), c.tag, c.setup);
  await expect.poll(() => texts(element)).toContain(c.spanish);
});

it.each(cases.filter((c) => c.also))('S9: $tag keeps the values of its placeholders', async (c) => {
  await loadSpanish();
  const element = mount(inSpanish(c.markup('')), c.tag, c.setup);
  for (const text of c.also ?? []) await expect.poll(() => texts(element)).toContain(text);
});

it.each(cases)('S4: an explicit label of $tag overrides the locale', async (c) => {
  await loadSpanish();
  const element = mount(inSpanish(c.markup(c.attr)), c.tag, c.setup);
  await expect.poll(() => texts(element)).toContain(c.custom);
  expect(texts(element)).not.toContain(c.spanish);
});

it.each(cases.filter(({ tag }) => ['ki-top-nav', 'ki-transcript', 'ki-user-menu'].includes(tag)))(
  'S2: the page locale translates $tag',
  async (c) => {
    await loadSpanish();
    setLocale('es');
    const element = mount(c.markup(''), c.tag, c.setup);
    await expect.poll(() => texts(element)).toContain(c.spanish);
  },
);

it('S9: the account button names the person, then the avatar initials, whatever the language', async () => {
  await loadSpanish();
  const menu = mount(inSpanish('<ki-user-menu name="Ana"></ki-user-menu>'), 'ki-user-menu');
  await expect.poll(() => texts(menu)).toContain('Cuenta: Ana, A');
});

it('S3: a step validation message is Spanish and keeps its limit', async () => {
  await loadSpanish();
  const step = mount(
    inSpanish('<ki-wizard-step step-id="datos" label="Datos"></ki-wizard-step>'),
    'ki-wizard-step',
    (element) => {
      element.schema = {
        type: 'object',
        properties: { nombre: { type: 'string', title: 'Nombre', minLength: 5, default: 'ab' } },
      };
    },
  );
  const input = () => step.shadowRoot?.querySelector<Loose>('ki-input');
  await expect.poll(() => input()?.value).toBe('ab');
  expect(await (step as unknown as { validate: () => Promise<boolean> }).validate()).toBe(false);
  expect(input()?.customError).toBe('Introduce al menos 5 caracteres.');
});

const field = (attrs: string) => inSpanish(`<ki-textarea label="Notas" ${attrs}></ki-textarea>`);
const message = (element: Loose) => element.validationMessage as string;

it('S3: the over-limit message of a textarea is Spanish', async () => {
  await loadSpanish();
  const area = mount(field('maxlength="5" value="abcdefgh"'), 'ki-textarea');
  await expect
    .poll(() => message(area))
    .toBe('Acorta el texto para ajustarlo al límite de caracteres.');
});

it('S9: the minimum-length message of a textarea keeps its number', async () => {
  await loadSpanish();
  const area = mount(field('minlength="5" value="abc"'), 'ki-textarea');
  await expect.poll(() => message(area)).toBe('Escribe al menos 5 caracteres.');
});

it('S4: an explicit maxlength-error-text wins and fills in {max}', async () => {
  await loadSpanish();
  const area = mount(
    field('maxlength="5" value="abcdefgh" maxlength-error-text="Máximo {max} caracteres"'),
    'ki-textarea',
  );
  await expect.poll(() => message(area)).toBe('Máximo 5 caracteres');
});

it('S2: the page locale translates the over-limit message of a textarea', async () => {
  await loadSpanish();
  setLocale('es');
  const area = mount(
    '<ki-textarea label="Notas" maxlength="5" value="abcdefgh"></ki-textarea>',
    'ki-textarea',
  );
  await expect
    .poll(() => message(area))
    .toBe('Acorta el texto para ajustarlo al límite de caracteres.');
});
