// WebKit parses the unprefixed user-select but selects text by
// -webkit-user-select alone. Chromium and Gecko alias the two names, so the
// computed check below can only fail in WebKit; the shipped-style check
// fails in every engine when a component drops the prefixed declaration.
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { KiButton, defineCustomElement as defineButton } from '../dist/components/ki-button.js';
import {
  KiCodeBlock,
  defineCustomElement as defineCodeBlock,
} from '../dist/components/ki-code-block.js';
import { KiSlider, defineCustomElement as defineSlider } from '../dist/components/ki-slider.js';

const styles = document.createElement('style');
const fixture = document.createElement('div');

beforeAll(() => {
  defineButton();
  defineCodeBlock();
  defineSlider();
  styles.textContent = tokensCss;
  document.head.append(styles);
  document.body.append(fixture);
});

afterEach(() => {
  fixture.replaceChildren();
});

afterAll(() => {
  fixture.remove();
  styles.remove();
});

function shippedStyle(component: unknown): string {
  const style = (component as { style?: unknown }).style;
  if (typeof style !== 'string') throw new Error('Missing component style');
  return style;
}

function declarations(block: string): Map<string, string> {
  const properties = new Map<string, string>();
  for (const declaration of block.split(';')) {
    const colon = declaration.indexOf(':');
    if (colon !== -1) {
      properties.set(declaration.slice(0, colon).trim(), declaration.slice(colon + 1).trim());
    }
  }
  return properties;
}

// Every declaration block that sets user-select also sets the prefixed name
// to the same value.
function unprefixedUserSelectBlocks(css: string): string[] {
  return css
    .replace(/\/\*[\s\S]*?\*\//gu, '')
    .split(/[{}]/u)
    .filter((block) => {
      const properties = declarations(block);
      return (
        properties.has('user-select') &&
        properties.get('-webkit-user-select') !== properties.get('user-select')
      );
    });
}

async function rendered(html: string, selector: string): Promise<HTMLElement> {
  fixture.innerHTML = html;
  const host = fixture.firstElementChild;
  if (!(host instanceof HTMLElement)) throw new Error('Missing host');
  await expect.poll(() => host.shadowRoot?.querySelector(selector)).toBeTruthy();
  const target = host.shadowRoot?.querySelector<HTMLElement>(selector);
  if (!target) throw new Error(`Missing ${selector}`);
  return target;
}

function expectWebKitUserSelectNone(element: HTMLElement): void {
  const value = getComputedStyle(element).getPropertyValue('-webkit-user-select');
  if (value !== '') expect(value).toBe('none');
}

describe.each([
  {
    tag: 'ki-button',
    component: KiButton,
    html: '<ki-button>Save</ki-button>',
    selector: 'button',
  },
  {
    tag: 'ki-code-block',
    component: KiCodeBlock,
    html: '<ki-code-block line-numbers>const size = 3;</ki-code-block>',
    selector: '.line-number',
  },
  {
    tag: 'ki-slider',
    component: KiSlider,
    html: '<ki-slider label="Volume"></ki-slider>',
    selector: '.interaction',
  },
])('$tag', ({ component, html, selector }) => {
  it('pairs each shipped user-select with its WebKit prefix', () => {
    expect(unprefixedUserSelectBlocks(shippedStyle(component))).toEqual([]);
  });

  it('computes -webkit-user-select: none where the engine exposes it', async () => {
    expectWebKitUserSelectNone(await rendered(html, selector));
  });
});
