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

// The Spanish pack registers when its module loads.
const loadSpanish = () => import('../locales/es.js');

const hills = new URL('../src/components/ki-image/fixtures/hills.svg?no-inline', import.meta.url)
  .href;
const refusedImage =
  'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

function mount(html: string): void {
  fixture.innerHTML = html;
}

interface Group2Case {
  readonly tag: string;
  /** The element, with `attrs` written into its opening tag. */
  readonly markup: (attrs: string) => string;
  /** The attribute that sets one built-in string explicitly. */
  readonly attr: string;
  /** Resolves when the built-in string shows in Spanish. */
  readonly spanish: () => Promise<void>;
  /** Resolves when the explicit string shows and the Spanish one does not. */
  readonly explicit: () => Promise<void>;
}

const present = (locator: ReturnType<typeof page.getByText>) =>
  expect.element(locator).toBeInTheDocument();

const exactText = (text: string) => page.getByText(text, { exact: true });
const exactButton = (name: string | RegExp) =>
  page.getByRole('button', typeof name === 'string' ? { name, exact: true } : { name });

const cases: readonly Group2Case[] = [
  {
    tag: 'ki-context-meter',
    markup: (attrs) => `<ki-context-meter used="50" max="100" ${attrs}></ki-context-meter>`,
    attr: 'label="Uso"',
    spanish: () => present(exactButton(/^Contexto usado: /u)),
    explicit: async () => {
      await present(exactButton(/^Uso: /u));
      expect(exactButton(/^Contexto usado: /u).query()).toBeNull();
    },
  },
  {
    tag: 'ki-conversation',
    markup: (attrs) => `<ki-conversation ${attrs}><p>Hola</p></ki-conversation>`,
    attr: 'label="Registro"',
    spanish: () => present(page.getByRole('log', { name: 'Conversación', exact: true })),
    explicit: async () => {
      await present(page.getByRole('log', { name: 'Registro', exact: true }));
      expect(page.getByRole('log', { name: 'Conversación', exact: true }).query()).toBeNull();
    },
  },
  {
    tag: 'ki-conversation-list',
    markup: (attrs) => `<ki-conversation-list searchable ${attrs}></ki-conversation-list>`,
    attr: 'empty-label="Vacío"',
    spanish: () => present(exactText('No hay conversaciones')),
    explicit: async () => {
      await present(exactText('Vacío'));
      expect(exactText('No hay conversaciones').query()).toBeNull();
    },
  },
  {
    tag: 'ki-copy-button',
    markup: (attrs) => `<ki-copy-button value="x" ${attrs}></ki-copy-button>`,
    attr: 'label="Duplicar"',
    spanish: () => present(exactButton('Copiar')),
    explicit: async () => {
      await present(exactButton('Duplicar'));
      expect(exactButton('Copiar').query()).toBeNull();
    },
  },
  {
    tag: 'ki-date-picker',
    markup: (attrs) => `<ki-date-picker label="Fecha" ${attrs}></ki-date-picker>`,
    attr: 'choose-label="Escoger"',
    spanish: () => present(exactButton('Elegir fecha')),
    explicit: async () => {
      await present(exactButton('Escoger'));
      expect(exactButton('Elegir fecha').query()).toBeNull();
    },
  },
  {
    tag: 'ki-diagram',
    markup: (attrs) => `<ki-diagram ${attrs}></ki-diagram>`,
    attr: 'missing-metadata-label="Falta la descripción"',
    spanish: () => present(exactText('Indica un encabezado y una descripción para el diagrama.')),
    explicit: async () => {
      await present(exactText('Falta la descripción'));
      expect(
        exactText('Indica un encabezado y una descripción para el diagrama.').query(),
      ).toBeNull();
    },
  },
  {
    tag: 'ki-diff',
    markup: (attrs) => `<ki-diff old="a" new="b" filename="x.ts" ${attrs}></ki-diff>`,
    attr: 'unified-label="Una"',
    spanish: () => present(exactText('Unificada')),
    explicit: async () => {
      await present(exactText('Una'));
      expect(exactText('Unificada').query()).toBeNull();
    },
  },
  {
    tag: 'ki-fab-menu',
    markup: (attrs) =>
      `<ki-fab-menu label="Crear" open ${attrs}><ki-fab-menu-item value="a">Uno</ki-fab-menu-item><ki-fab-menu-item value="b">Dos</ki-fab-menu-item></ki-fab-menu>`,
    attr: 'close-label="Plegar"',
    spanish: () => present(exactButton('Cerrar el menú')),
    explicit: async () => {
      await present(exactButton('Plegar'));
      expect(exactButton('Cerrar el menú').query()).toBeNull();
    },
  },
  {
    tag: 'ki-file-card',
    markup: (attrs) => `<ki-file-card name="informe.pdf" state="error" ${attrs}></ki-file-card>`,
    attr: 'error-label="Falló"',
    spanish: () => present(exactText('Error al subir')),
    explicit: async () => {
      await present(exactText('Falló'));
      expect(exactText('Error al subir').query()).toBeNull();
    },
  },
  {
    tag: 'ki-file-tree',
    markup: (attrs) => `<ki-file-tree files-json="[]" ${attrs}></ki-file-tree>`,
    attr: 'empty-label="Sin nada"',
    spanish: () => present(exactText('No hay archivos')),
    explicit: async () => {
      await present(exactText('Sin nada'));
      expect(exactText('No hay archivos').query()).toBeNull();
    },
  },
  {
    tag: 'ki-file-upload',
    markup: (attrs) => `<ki-file-upload label="Adjuntos" ${attrs}></ki-file-upload>`,
    attr: 'browse-label="Elegir"',
    spanish: () => present(exactButton('Buscar archivos')),
    explicit: async () => {
      await present(exactButton('Elegir'));
      expect(exactButton('Buscar archivos').query()).toBeNull();
    },
  },
  {
    tag: 'ki-filter-bar',
    markup: (attrs) => `<ki-filter-bar ${attrs}></ki-filter-bar>`,
    attr: 'label="Mis filtros"',
    spanish: () => present(page.getByRole('search', { name: 'Filtros', exact: true })),
    explicit: async () => {
      await present(page.getByRole('search', { name: 'Mis filtros', exact: true }));
      expect(page.getByRole('search', { name: 'Filtros', exact: true }).query()).toBeNull();
    },
  },
  {
    tag: 'ki-form',
    markup: (attrs) => `<ki-form ${attrs}><p>Datos</p></ki-form>`,
    attr: 'submit-label="Mandar"',
    spanish: () => present(exactButton('Enviar')),
    explicit: async () => {
      await present(exactButton('Mandar'));
      expect(exactButton('Enviar').query()).toBeNull();
    },
  },
  {
    tag: 'ki-icon-button',
    markup: (attrs) => `<ki-icon-button label="Guardar" loading ${attrs}></ki-icon-button>`,
    attr: 'loading-label="Espera"',
    spanish: () => present(exactText('Cargando')),
    explicit: async () => {
      await present(exactText('Espera'));
      expect(exactText('Cargando').query()).toBeNull();
    },
  },
  {
    tag: 'ki-image',
    markup: (attrs) =>
      `<ki-image src="${refusedImage}" alt="Plano" ratio="1:1" ${attrs}></ki-image>`,
    attr: 'fallback-label="Sin imagen"',
    spanish: () =>
      present(page.getByRole('img', { name: 'Imagen no disponible: Plano', exact: true })),
    explicit: async () => {
      await present(page.getByRole('img', { name: 'Sin imagen: Plano', exact: true }));
      expect(
        page.getByRole('img', { name: 'Imagen no disponible: Plano', exact: true }).query(),
      ).toBeNull();
    },
  },
  {
    tag: 'ki-input',
    markup: (attrs) =>
      `<ki-input label="Nombre" ${attrs}><ki-ai-label slot="end"></ki-ai-label></ki-input>`,
    attr: 'ai-suggestion-text="Propuesto"',
    spanish: () =>
      expect
        .element(page.getByRole('textbox', { name: 'Nombre', exact: true }))
        .toHaveAccessibleDescription('Sugerido por IA'),
    explicit: () =>
      expect
        .element(page.getByRole('textbox', { name: 'Nombre', exact: true }))
        .toHaveAccessibleDescription('Propuesto'),
  },
  {
    tag: 'ki-json-viewer',
    markup: (attrs) => `<ki-json-viewer json="{" ${attrs}></ki-json-viewer>`,
    attr: 'invalid-label="Roto"',
    spanish: () => present(exactText('JSON no válido')),
    explicit: async () => {
      await present(exactText('Roto'));
      expect(exactText('JSON no válido').query()).toBeNull();
    },
  },
  {
    tag: 'ki-kbd',
    markup: (attrs) => `<ki-kbd keys="Shift+Enter" ${attrs}></ki-kbd>`,
    attr: 'shift-label="Cambiar"',
    spanish: () => present(exactText('Mayúsculas')),
    explicit: async () => {
      await present(exactText('Cambiar'));
      expect(exactText('Mayúsculas').query()).toBeNull();
    },
  },
  {
    tag: 'ki-lightbox',
    markup: (attrs) =>
      `<ki-lightbox open index="0" ${attrs}><ki-lightbox-item src="${hills}" alt="Colinas"></ki-lightbox-item></ki-lightbox>`,
    attr: 'close-label="Salir"',
    spanish: () => present(exactButton('Cerrar el visor')),
    explicit: async () => {
      await present(exactButton('Salir'));
      expect(exactButton('Cerrar el visor').query()).toBeNull();
    },
  },
];

it.each(cases)('S2: the page locale translates the built-in text of $tag', async (entry) => {
  await loadSpanish();
  setLocale('es');
  mount(entry.markup(''));
  await entry.spanish();
});

it.each(cases)('S3: the nearest language declaration translates $tag', async (entry) => {
  await loadSpanish();
  mount(`<div lang="es">${entry.markup('')}</div>`);
  await entry.spanish();
});

it.each(cases)('S4: an explicit string on $tag wins over the locale', async (entry) => {
  await loadSpanish();
  mount(`<div lang="es">${entry.markup(entry.attr)}</div>`);
  await entry.explicit();
});
