// Regressions of the 0.15 review: Material 3 theme, Spanish plurals, "Clear"
// wording and locale decimals.
import tokensCss from '@kimen/tokens/css?raw';
import material3Css from '@kimen/tokens/css/material3?raw';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { setLocale } from '../locales/index.js';
import { defineAllComponents } from './all-components';

const fixture = document.createElement('main');
const style = document.createElement('style');

beforeAll(async () => {
  defineAllComponents();
  style.textContent = tokensCss + material3Css;
  document.head.append(style);
  document.body.append(fixture);
  await import('../locales/es.js');
});

afterEach(() => {
  setLocale(undefined);
  fixture.replaceChildren();
  fixture.removeAttribute('data-ki-theme');
  fixture.removeAttribute('lang');
});

afterAll(() => {
  fixture.remove();
  style.remove();
});

type Loose = HTMLElement & Record<string, unknown>;

async function mount(markup: string, setup?: (element: Loose) => void): Promise<Loose> {
  fixture.innerHTML = markup;
  const element = fixture.firstElementChild as Loose;
  setup?.(element);
  await customElements.whenDefined(element.localName);
  await new Promise((resolve) => setTimeout(resolve, 50));
  return element;
}

function part(host: Element, selector: string): Element {
  const found = host.shadowRoot?.querySelector(selector);
  if (!found) throw new Error(`Missing ${selector}`);
  return found;
}

const spoken = (host: Element): string =>
  (host.shadowRoot?.textContent ?? '').replace(/\s+/gu, ' ');

async function selectFirstRow(table: Element): Promise<void> {
  const boxes = table.shadowRoot?.querySelectorAll<HTMLElement>(
    'tbody input[type="checkbox"], tbody ki-checkbox',
  );
  boxes?.[0]?.click();
  await new Promise((resolve) => setTimeout(resolve, 50));
}

describe('Material 3', () => {
  const theme = () => {
    fixture.setAttribute('data-ki-theme', 'material3');
  };

  it('styles the source-count summary', async () => {
    theme();
    const sources = await mount(
      '<ki-sources><ki-source id="study" href="https://example.org" title="Study"></ki-source></ki-sources>',
    );
    const summary = part(sources, '[part="summary"]');
    expect(getComputedStyle(summary).listStyleType).toBe('none');
    expect(parseFloat(getComputedStyle(summary).paddingInlineStart)).toBeGreaterThan(0);
    const chevron = part(sources, '.chevron');
    await expect.poll(() => getComputedStyle(chevron).display).not.toBe('none');
    expect(part(sources, 'details').hasAttribute('hidden')).toBe(false);
    await expect.poll(() => chevron.getBoundingClientRect().width).toBeGreaterThan(0);
  });

  it('does not paint a disabled tab as a hovered block', async () => {
    theme();
    const tabs = await mount(
      '<ki-tabs><ki-tab value="a" selected>One</ki-tab><ki-tab value="b" disabled>Two</ki-tab><ki-tab value="c">Three</ki-tab></ki-tabs>',
    );
    const [, disabled, rest] = [...tabs.querySelectorAll('ki-tab')];
    const off = getComputedStyle(disabled as Element);
    expect(off.backgroundColor).toMatch(/, 0\)$/u);
    expect(off.color).not.toBe(getComputedStyle(rest as Element).color);
  });

  it('keeps board columns and cards apart', async () => {
    theme();
    const board = await mount(
      '<ki-board label="B"><ki-board-column heading="A" value="a"><ki-board-card value="1">x</ki-board-card></ki-board-column><ki-board-column heading="B" value="b"></ki-board-column></ki-board>',
    );
    expect(getComputedStyle(part(board, '[part="lanes"]')).columnGap).toBe('12px');
    const card = board.querySelector('ki-board-card') as Element;
    const painted = [...(card.shadowRoot?.querySelectorAll('*') ?? []), card].map((node) =>
      parseFloat(getComputedStyle(node).paddingInlineStart),
    );
    expect(Math.max(...painted)).toBe(12);
  });

  it.each([
    ['ki-test-results', '<ki-test-results></ki-test-results>'],
    ['ki-transcript', '<ki-transcript></ki-transcript>'],
  ])('keeps the sections of %s apart', async (_tag, markup) => {
    theme();
    const element = await mount(markup);
    expect(getComputedStyle(part(element, '[part="panel"], [part="base"]')).rowGap).toBe('12px');
  });
});

describe('Spanish wording', () => {
  it('names the clear actions of the data table and filter bar by what they remove', async () => {
    setLocale('es');
    const table = await mount('<ki-data-table></ki-data-table>', (element) => {
      element.columns = [{ key: 'name', label: 'Name' }];
      element.rows = [{ id: '1', name: 'a' }];
      element.selectable = true;
    });
    await selectFirstRow(table);
    expect(spoken(table)).toContain('Quitar selección');
    expect(spoken(table)).not.toContain('Borrar');
    const bar = await mount('<ki-filter-bar></ki-filter-bar>', (element) => {
      element.filters = [{ key: 'k', label: 'K', options: [{ value: 'a', label: 'A' }] }];
      element.value = { k: 'a' };
    });
    expect(spoken(bar)).toContain('Quitar filtros');
    expect(spoken(bar)).not.toContain('Borrar');
  });
});

interface Plural {
  readonly name: string;
  readonly markup: string;
  readonly setup?: (element: Loose) => void;
  readonly ready?: (element: Loose) => Promise<void>;
  readonly english: string;
  readonly spanish: string;
}

const plurals: readonly Plural[] = [
  {
    name: 'ki-data-table selection',
    markup: '<ki-data-table></ki-data-table>',
    setup: (element) => {
      element.columns = [{ key: 'name', label: 'Name' }];
      element.rows = [{ id: '1', name: 'a' }];
      element.selectable = true;
    },
    ready: selectFirstRow,
    english: '1 selected',
    spanish: '1 seleccionado',
  },
  {
    name: 'ki-filter-bar results',
    markup: '<ki-filter-bar results="1"></ki-filter-bar>',
    english: '1 result',
    spanish: '1 resultado',
  },
  {
    name: 'ki-sidebar-item count',
    markup: '<ki-sidebar-item href="#" count="1">Inbox</ki-sidebar-item>',
    english: '1 new',
    spanish: '1 nuevo',
  },
  {
    name: 'ki-mobile-nav-item count',
    markup: '<ki-mobile-nav-item href="#" count="1">Inbox</ki-mobile-nav-item>',
    english: '1 new',
    spanish: '1 nuevo',
  },
  {
    name: 'ki-plan progress',
    markup: '<ki-plan><ki-plan-step state="done">One</ki-plan-step></ki-plan>',
    english: '1 of 1 done',
    spanish: '1 de 1 hecho',
  },
  {
    name: 'ki-stack-trace folded frames',
    markup: '<ki-stack-trace></ki-stack-trace>',
    setup: (element) => {
      element.trace =
        'Error: boom\n    at run (/app/src/a.ts:1:1)\n    at next (/app/node_modules/x/i.js:2:2)';
    },
    english: 'Show 1 internal frame',
    spanish: 'Mostrar 1 marco interno',
  },
];

describe('singular wording', () => {
  it.each(plurals)(
    '$name in English and Spanish',
    async ({ markup, setup, ready, english, spanish }) => {
      const element = await mount(markup, setup);
      // The text as a whole phrase: a plural would go on with another letter.
      const says = (text: string) =>
        spoken(element)
          .split(text)
          .slice(1)
          .some((rest) => !/^[a-z]/u.test(rest));
      await ready?.(element);
      expect(says(english), spoken(element)).toBe(true);
      setLocale('es');
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(says(spanish), spoken(element)).toBe(true);
    },
  );

  it('keeps a host template for one item', async () => {
    setLocale('es');
    const bar = await mount(
      '<ki-filter-bar results="1" results-label="{count} coches"></ki-filter-bar>',
    );
    expect(spoken(bar)).toContain('1 coches');
  });
});

describe('decimals follow the page language', () => {
  it('in ki-file-card, ki-terminal and ki-rating', async () => {
    fixture.lang = 'es';
    const card = await mount('<ki-file-card name="a.pdf" size="1700000"></ki-file-card>');
    expect(spoken(card)).toContain('1,7 MB');
    const terminal = await mount(
      '<ki-terminal command="ls" status="success" duration="8400"></ki-terminal>',
    );
    expect(spoken(terminal)).toContain('8,4 s');
    const rating = await mount('<ki-rating value="4.3" readonly label="Score"></ki-rating>');
    expect(spoken(rating)).toContain('4,3');
    expect(spoken(rating)).not.toContain('4.3');
    expect(
      rating.shadowRoot?.querySelector('[part="scale"]')?.getAttribute('aria-label'),
    ).toContain('4,3');
  });
});
