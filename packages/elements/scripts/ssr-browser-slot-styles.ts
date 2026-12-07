import assert from 'node:assert/strict';

import { defineBrowserCommand } from '@vitest/browser-playwright';

import { withIsolatedPage } from './ssr-browser-command.ts';
import { firstPaintDocuments } from './ssr-browser-documents.ts';
import { documentedExamples } from './ssr-example-fixtures.mjs';
import { composeExample } from './ssr-example-states.mjs';

function slotAppearance(keys: string[] | null) {
  const elements: Element[] = [];
  const assigned = new Set<Element>();
  function visit(root: Document | ShadowRoot) {
    for (const element of root.querySelectorAll('*')) {
      if (element.hasAttribute('data-ssr-source')) elements.push(element);
      if (element instanceof HTMLSlotElement) {
        for (const item of element.assignedElements({ flatten: true })) {
          assigned.add(item);
        }
      }
      if (element.shadowRoot) visit(element.shadowRoot);
    }
  }
  visit(document);

  const properties = [
    'display',
    'visibility',
    'position',
    'color',
    'background-color',
    'font-family',
    'font-size',
    'font-weight',
    'font-style',
    'line-height',
    'direction',
    'text-align',
    'text-decoration-line',
    'white-space',
    'cursor',
    'outline-style',
    'outline-width',
    'outline-color',
    'outline-offset',
    'padding-inline-start',
    'padding-inline-end',
    'margin-block-start',
    'margin-inline-start',
    'align-self',
    'order',
  ];
  const pseudo = ['content', 'position', 'inset-inline-start', 'inset-block-start', 'z-index'];
  function styles(element: Element, names: string[], selector?: string) {
    const computed = getComputedStyle(element, selector);
    return Object.fromEntries(names.map((name) => [name, computed.getPropertyValue(name)]));
  }
  function composedText(root: Element): string[] {
    const range = document.createRange();
    function text(node: Node): string[] {
      if (node instanceof Text) {
        const value = node.data.replace(/\s+/gu, ' ').trim();
        if (!value) return [];
        range.selectNodeContents(node);
        return range.getClientRects().length ? [value] : [];
      }
      if (!(node instanceof Element) || node.matches('script, style')) return [];
      // Range geometry can still include the UA-hidden content of a closed details.
      if (node instanceof HTMLDetailsElement && !node.open) {
        const summary = node.querySelector(':scope > summary');
        return summary ? text(summary) : [];
      }
      const children =
        node instanceof HTMLSlotElement
          ? node.assignedNodes({ flatten: true })
          : (node.shadowRoot ?? node).childNodes;
      return [...children].flatMap(text);
    }
    return text(root);
  }

  function isUnassigned(element: Element): boolean {
    let node: Element | null = element;
    while (node) {
      if (node.matches('[data-ki-ssr-unassigned][hidden]')) return true;
      if (node.assignedSlot) {
        node = node.assignedSlot;
      } else {
        const parent: Element | null = node.parentElement;
        if (parent?.shadowRoot) return true;
        const root = node.getRootNode();
        node = parent ?? (root instanceof ShadowRoot ? root.host : null);
      }
    }
    return false;
  }

  const results = [];
  for (const element of elements) {
    const key = element.getAttribute('data-ssr-source') ?? '';
    if (keys ? !keys.includes(key) : !assigned.has(element)) continue;
    const initial = styles(element, properties);
    // A nested slot can have assignments inside an unassigned ancestor.
    // Check composition directly because computed styles can exist there.
    const tag = element.localName;
    if (isUnassigned(element)) {
      results.push({ key, tag, unassigned: true, boxes: element.getClientRects().length });
      continue;
    }
    // Inside a closed popover or a clipped slot, engines can report display
    // before blockification. Keep display:none distinct and compare box
    // generation independently of how the unused display value serializes.
    if (initial['display'] !== 'none' && element.getClientRects().length === 0) {
      initial['display'] = 'unpainted';
    }
    const after = styles(element, pseudo, '::after');
    const before = styles(element, pseudo, '::before');
    const interactive = element instanceof HTMLElement || element instanceof SVGElement;
    if (interactive && element.tabIndex >= 0) element.focus({ preventScroll: true });
    const focused = element.matches(':focus')
      ? {
          focusVisible: element.matches(':focus-visible'),
          outline: styles(element, [
            'outline-style',
            'outline-width',
            'outline-color',
            'outline-offset',
          ]),
          after: styles(element, pseudo, '::after'),
        }
      : null;
    if (interactive && focused) element.blur();
    results.push({ key, tag, text: composedText(element), initial, before, after, focused });
  }
  return results.sort((left, right) => left.key.localeCompare(right.key));
}

function focusableDeferredActions() {
  const focusable: string[] = [];
  function visit(root: Document | ShadowRoot) {
    for (const element of root.querySelectorAll<HTMLElement>('*')) {
      const owner = element.getAttribute('data-ki-ssr-action');
      if (owner && typeof element.focus === 'function') {
        element.focus({ preventScroll: true });
        if (root.activeElement === element) {
          focusable.push(`${owner}: ${element.getAttribute('aria-label') ?? element.localName}`);
          element.blur();
        }
      }
      if (element.shadowRoot) visit(element.shadowRoot);
    }
  }
  visit(document);
  return focusable;
}

export const ssrSlotStyles = defineBrowserCommand(async ({ page }) =>
  withIsolatedPage(page, { javaScriptEnabled: false, reducedMotion: 'reduce' }, async (fixture) => {
    const documents = await firstPaintDocuments(fixture);
    let compared = 0;
    let svg = 0;
    for (const { name, markup } of documentedExamples) {
      const input = composeExample(markup, true);
      await documents.render(input, 'declarative-shadow-dom');
      assert.deepEqual(
        await fixture.evaluate(focusableDeferredActions),
        [],
        `${name} (DSD tab stops)`,
      );
      const dsd = await fixture.evaluate(slotAppearance, null);
      await documents.render(input, 'scoped');
      assert.deepEqual(
        await fixture.evaluate(focusableDeferredActions),
        [],
        `${name} (scoped tab stops)`,
      );
      if (dsd.length === 0) continue;
      const scoped = await fixture.evaluate(
        slotAppearance,
        dsd.map(({ key }) => key),
      );
      assert.deepEqual(scoped, dsd, name);
      compared += 1;
      svg += dsd.filter(({ tag }) => tag === 'svg').length;
    }
    assert.ok(compared, 'No documented slot examples were compared');
    return { compared, svg };
  }),
);
