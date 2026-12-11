// @spec:001-tokens-theming
//
// S17: before a component script registers its tags, a custom element is an
// inline box, so the items of a group run together as one line of text
// ("Usarlo yaEntenderloA mano"). The page contract lays those items out as
// blocks until their tags register, and leaves registered components exactly
// as their own styles lay them out.
//
// S19: the same window must not show what a closed component hides once it
// registers. A row menu, a select's options, a dialog and a disclosure body
// would otherwise take room, then vanish at registration and shift the page.
//
// The tests run in file order on purpose: every test before the last one
// needs the tags unregistered, and the last one registers them.
import { afterEach, describe, expect, it } from 'vitest';

import pageContractCss from '@kimen/tokens/css/base?raw';
import onmarsCss from '@kimen/tokens/css?raw';
import { defineCustomElement as defineKiRadio } from '../dist/components/ki-radio.js';
import { defineCustomElement as defineKiRadioGroup } from '../dist/components/ki-radio-group.js';
import { defineCustomElement as defineKiSegment } from '../dist/components/ki-segment.js';
import { defineCustomElement as defineKiSegmentedControl } from '../dist/components/ki-segmented-control.js';
import { componentTags } from './all-components';

const TOKENS_ID = 'pre-registration-tokens';
const PAGE_CONTRACT_ID = 'pre-registration-page-contract';
const RENDER_DEADLINE_MS = 1500;
// No whitespace between the items, as a framework or a minifier emits them:
// nothing but layout keeps one label from running into the next.
const MARKUP =
  '<ki-segmented-control label="Mode"><ki-segment value="now">Usarlo ya</ki-segment><ki-segment value="learn">Entenderlo</ki-segment><ki-segment value="manual">A mano</ki-segment></ki-segmented-control>' +
  '<ki-radio-group label="Tu respuesta"><ki-radio value="yes">Sí</ki-radio><ki-radio value="no">No</ki-radio><ki-radio value="maybe">Quizá</ki-radio></ki-radio-group>';

function load(css: string, id: string): void {
  if (document.getElementById(id) !== null) return;
  const style = document.createElement('style');
  style.id = id;
  style.textContent = css;
  document.head.append(style);
}

// Closed overlays and the content they hide until they open. The tooltip
// trigger and the failed call stay visible once registered, so they stay
// visible here too.
const CLOSED_MARKUP =
  '<ki-menu><ki-menu-item value="edit">Edit row</ki-menu-item><ki-menu-item value="remove">Remove row</ki-menu-item></ki-menu>' +
  '<ki-select label="Pick"><ki-option value="a">Alpha</ki-option><ki-option value="b">Beta</ki-option></ki-select>' +
  '<ki-combobox label="Find"><ki-option value="c">Gamma</ki-option></ki-combobox>' +
  '<ki-dialog heading="Confirm">Are you sure?</ki-dialog>' +
  '<ki-drawer heading="Filters">Drawer text</ki-drawer>' +
  '<ki-details><span slot="summary">More</span><p>Details body</p></ki-details>' +
  '<ki-tool-call name="lookup" status="done"><pre slot="output">Done output</pre></ki-tool-call>';
const KEPT_MARKUP =
  '<ki-tooltip label="Help"><button type="button">Trigger</button></ki-tooltip>' +
  '<ki-tool-call name="lookup" status="failed"><pre slot="error">Failure text</pre></ki-tool-call>';
const OPEN_MARKUP =
  '<ki-menu open><ki-menu-item value="edit">Edit row</ki-menu-item></ki-menu>' +
  '<ki-dialog open heading="Confirm">Are you sure?</ki-dialog>' +
  '<ki-details open><span slot="summary">More</span><p>Details body</p></ki-details>';

function mount(markup = MARKUP): HTMLElement {
  const main = document.createElement('main');
  main.innerHTML = markup;
  document.body.replaceChildren(main);
  return main;
}

/** The block offset of each item: equal offsets mean one shared line. */
function lineOffsets(main: HTMLElement, tag: string): number[] {
  return [...main.querySelectorAll(tag)].map((item) => item.getBoundingClientRect().top);
}

/** What the browser lays out for each item: its box and its display type. */
function layoutOf(main: HTMLElement): string[] {
  return [
    ...main.querySelectorAll('ki-segment, ki-radio, ki-segmented-control, ki-radio-group'),
  ].map((element) => {
    const { top, left, width, height } = element.getBoundingClientRect();
    const box = [top, left, width, height].map(String).join(' ');
    return `${element.localName} ${getComputedStyle(element).display} ${box}`;
  });
}

/** Whether the element generates any box: false when it or an ancestor is display: none. */
function takesRoom(element: Element | null): boolean {
  if (element === null) throw new Error('the markup under test is missing an element');
  return element.getClientRects().length > 0;
}

async function nextFrame(): Promise<void> {
  await new Promise((resolve) => requestAnimationFrame(resolve));
}

afterEach(() => {
  document.getElementById(PAGE_CONTRACT_ID)?.remove();
  document.body.replaceChildren();
});

describe('unregistered group items', () => {
  it('S17 runs together on one line without the page contract', () => {
    // The failure the page contract answers, so the next test cannot pass
    // vacuously on a page where the items already stack.
    load(onmarsCss, TOKENS_ID);
    const main = mount();

    expect(customElements.get('ki-segment')).toBeUndefined();
    expect(new Set(lineOffsets(main, 'ki-segment')).size).toBe(1);
    expect(new Set(lineOffsets(main, 'ki-radio')).size).toBe(1);
  });

  it('S17 puts each segment and each radio on its own line with the page contract', () => {
    load(onmarsCss, TOKENS_ID);
    load(pageContractCss, PAGE_CONTRACT_ID);
    const main = mount();

    for (const tag of ['ki-segment', 'ki-radio']) {
      const offsets = lineOffsets(main, tag);
      expect(offsets, `${tag} items stack, one per line`).toEqual(
        [...offsets].sort((left, right) => left - right),
      );
      expect(new Set(offsets).size, `${tag} items stack, one per line`).toBe(offsets.length);
    }
  });

  it('S17 lays out only Kimen tags, so other custom elements keep their own default', () => {
    const selector = /:where\(([^)]*)\):where\(:not\(:defined\)\)/u.exec(pageContractCss);
    if (selector === null) {
      throw new Error('the page contract must carry its pre-registration rule');
    }
    const tags = (selector[1] ?? '').split(',').map((tag) => tag.trim());
    const known = new Set<string>(componentTags);

    expect(tags.length).toBeGreaterThan(0);
    expect(tags.filter((tag) => !known.has(tag))).toEqual([]);
  });
});

describe('unregistered closed overlays', () => {
  it('S19 takes room for the content of closed overlays without the page contract', () => {
    // The failure the page contract answers, so the next test cannot pass
    // vacuously on a page where the content is already out of the way.
    load(onmarsCss, TOKENS_ID);
    const main = mount(CLOSED_MARKUP);

    expect(customElements.get('ki-menu')).toBeUndefined();
    for (const selector of ['ki-menu-item', 'ki-option', 'ki-drawer', 'ki-details p']) {
      expect(takesRoom(main.querySelector(selector)), `${selector} before the contract`).toBe(true);
    }
  });

  it('S19 hides the content of closed overlays with the page contract', () => {
    load(onmarsCss, TOKENS_ID);
    load(pageContractCss, PAGE_CONTRACT_ID);
    const main = mount(CLOSED_MARKUP);

    for (const selector of [
      'ki-menu',
      'ki-menu-item',
      'ki-select ki-option',
      'ki-combobox ki-option',
      'ki-dialog',
      'ki-drawer',
      'ki-details p',
      'ki-tool-call pre',
    ]) {
      for (const element of main.querySelectorAll(selector)) {
        expect(takesRoom(element), `${selector} stays out of the way`).toBe(false);
      }
    }
    // What the registered disclosure also shows while closed.
    expect(takesRoom(main.querySelector('ki-details [slot="summary"]'))).toBe(true);
  });

  it('S19 keeps the content of open markup visible', () => {
    load(onmarsCss, TOKENS_ID);
    load(pageContractCss, PAGE_CONTRACT_ID);
    const main = mount(OPEN_MARKUP);

    for (const selector of ['ki-menu', 'ki-menu-item', 'ki-dialog', 'ki-details p']) {
      expect(takesRoom(main.querySelector(selector)), `${selector} is open`).toBe(true);
    }
  });

  it('S19 keeps visible what the registered component also shows while closed', () => {
    load(onmarsCss, TOKENS_ID);
    load(pageContractCss, PAGE_CONTRACT_ID);
    const main = mount(KEPT_MARKUP);

    // The tooltip wraps its trigger; a failed call opens itself.
    expect(takesRoom(main.querySelector('ki-tooltip button'))).toBe(true);
    expect(takesRoom(main.querySelector('ki-tool-call pre'))).toBe(true);
  });

  it('S19 hides only Kimen tags, so other custom elements keep their own default', () => {
    const lists = [...pageContractCss.matchAll(/:where\(([^)]*)\):where\(:is\(/gu)];
    const known = new Set<string>(componentTags);
    const tags = lists.flatMap((list) => (list[1] ?? '').split(',').map((tag) => tag.trim()));

    expect(tags.length).toBeGreaterThan(0);
    expect(tags.filter((tag) => !known.has(tag))).toEqual([]);
  });
});

describe('registered components', () => {
  it('S17 lay out exactly as without the page contract once their tags register', async () => {
    defineKiSegmentedControl();
    defineKiSegment();
    defineKiRadioGroup();
    defineKiRadio();
    load(onmarsCss, TOKENS_ID);
    load(pageContractCss, PAGE_CONTRACT_ID);
    const main = mount();
    const hosts = [...main.querySelectorAll('ki-segmented-control, ki-radio-group')];
    const deadline = Date.now() + RENDER_DEADLINE_MS;
    while (
      hosts.some((host) => host.shadowRoot?.hasChildNodes() !== true) &&
      Date.now() < deadline
    ) {
      await nextFrame();
    }
    await nextFrame();
    await nextFrame();
    const withContract = layoutOf(main);

    document.getElementById(PAGE_CONTRACT_ID)?.remove();
    await nextFrame();

    expect(customElements.get('ki-segment')).toBeDefined();
    expect(hosts.every((host) => host.shadowRoot?.hasChildNodes() === true)).toBe(true);
    expect(layoutOf(main)).toEqual(withContract);
    // A registered segment is laid out by its own host style (a flex row
    // item), never by the fallback's block.
    expect(getComputedStyle(main.querySelector('ki-segment') as Element).display).not.toBe('block');
  });
});
