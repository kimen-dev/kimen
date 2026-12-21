import { required } from './display-structure';
// @spec:016-ki-list
import { beforeAll, describe, expect, it } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';

const { ariaSnapshot, emulateReducedMotion } = commands as unknown as {
  emulateReducedMotion: (mode: 'reduce' | null) => Promise<void>;
  ariaSnapshot: (selector: string) => Promise<string>;
};

import material3Css from '@kimen/tokens/css/material3?raw';
import tokensCss from '@kimen/tokens/css?raw';
import { defineCustomElement as defineKiBadge } from '../dist/components/ki-badge.js';
import { defineCustomElement as defineKiList } from '../dist/components/ki-list.js';
import { defineCustomElement as defineKiListItem } from '../dist/components/ki-list-item.js';
import { defineCustomElement as defineKiSwitch } from '../dist/components/ki-switch.js';
import { expectAccessible } from './axe';
import { repaintedUnderForcedDark } from './color-scheme';

const STYLE_ID = 'ki-list-browser-token-style';
const MATERIAL3_STYLE_ID = 'ki-list-browser-material3-token-style';

beforeAll(() => {
  defineKiBadge();
  defineKiList();
  defineKiListItem();
  defineKiSwitch();
});

function ensureTokens(): void {
  if (document.getElementById(STYLE_ID)) {
    return;
  }
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = tokensCss;
  document.head.append(style);
}

function ensureMaterial3Tokens(): void {
  if (document.getElementById(MATERIAL3_STYLE_ID)) {
    return;
  }
  const style = document.createElement('style');
  style.id = MATERIAL3_STYLE_ID;
  style.textContent = material3Css;
  document.head.append(style);
}

function cleanup(): HTMLElement {
  ensureTokens();
  document.body.replaceChildren();
  document.documentElement.removeAttribute('dir');
  document.documentElement.removeAttribute('data-ki-theme');
  document.documentElement.removeAttribute('data-ki-color-scheme');
  const main = document.createElement('main');
  document.body.append(main);
  return main;
}

async function settle(): Promise<void> {
  await customElements.whenDefined('ki-list');
  await customElements.whenDefined('ki-list-item');
  await new Promise((resolve) => requestAnimationFrame(resolve));
  await new Promise((resolve) => requestAnimationFrame(resolve));
  // The gated mount-entrance stagger runs in this non-reduced instance:
  // wait it out so geometry and axe contrast reads are end-state
  // deterministic (subtree walks the flat tree incl. slotted items).
  await Promise.all(
    document.body
      .getAnimations({ subtree: true })
      .map((animation) => animation.finished.catch(() => undefined)),
  );
}

async function mountList(html: string): Promise<HTMLElement> {
  const main = cleanup();
  main.innerHTML = html;
  await settle();
  const list = main.querySelector('ki-list');
  if (!list) {
    throw new Error('ki-list fixture missing');
  }
  return list;
}

function itemParts(item: Element): Record<'item' | 'start' | 'content' | 'end', HTMLElement> {
  const shadow = item.shadowRoot;
  const parts = {
    item: shadow?.querySelector('[part="item"]'),
    start: shadow?.querySelector('[part="start"]'),
    content: shadow?.querySelector('[part="content"]'),
    end: shadow?.querySelector('[part="end"]'),
  };

  for (const [name, part] of Object.entries(parts)) {
    expect(part, `${name} part`).toBeInstanceOf(HTMLElement);
  }

  return parts as Record<'item' | 'start' | 'content' | 'end', HTMLElement>;
}

describe('ki-list in a real browser', () => {
  it('S1 presents three items as one vertical list in source order', async () => {
    const list = await mountList(`
      <ki-list>
        <ki-list-item>Email</ki-list-item>
        <ki-list-item>Notifications</ki-list-item>
        <ki-list-item>Storage</ki-list-item>
      </ki-list>
    `);
    const items = [...list.querySelectorAll('ki-list-item')];
    const rects = items.map((item) => item.getBoundingClientRect());
    const [emailRect, notificationsRect, storageRect] = rects;

    expect(items.map((item) => item.textContent.trim())).toEqual([
      'Email',
      'Notifications',
      'Storage',
    ]);
    expect(emailRect).toBeDefined();
    expect(notificationsRect).toBeDefined();
    expect(storageRect).toBeDefined();
    if (!emailRect || !notificationsRect || !storageRect) {
      throw new Error('expected three item rects');
    }
    expect(emailRect.top).toBeLessThan(notificationsRect.top);
    expect(notificationsRect.top).toBeLessThan(storageRect.top);
  });

  it('S2 composes avatar, primary, secondary and trailing meta in reading order', async () => {
    const list = await mountList(`
      <ki-list>
        <ki-list-item>
          <span slot="start" data-test="avatar">AG</span>
          <span data-test="primary">Ana Garcia</span>
          <span slot="secondary" data-test="secondary">ana@onmars.dev</span>
          <span slot="end" data-test="meta">9:41</span>
        </ki-list-item>
      </ki-list>
    `);
    const item = list.querySelector('ki-list-item');
    if (!item) {
      throw new Error('ki-list-item fixture missing');
    }
    const parts = itemParts(item);
    const avatar = list.querySelector('[data-test="avatar"]');
    const primary = list.querySelector('[data-test="primary"]');
    const secondary = list.querySelector('[data-test="secondary"]');
    const meta = list.querySelector('[data-test="meta"]');

    expect(avatar?.getBoundingClientRect().left).toBeLessThan(
      primary?.getBoundingClientRect().left ?? 0,
    );
    expect(primary?.getBoundingClientRect().top).toBeLessThan(
      secondary?.getBoundingClientRect().top ?? 0,
    );
    expect(meta?.getBoundingClientRect().left).toBeGreaterThan(
      parts.content.getBoundingClientRect().right,
    );
  });

  it('S2 styles trailing meta and leading media from tokens instead of page defaults', async () => {
    const list = await mountList(`
      <ki-list>
        <ki-list-item>
          <span slot="start" data-test="avatar">AG</span>
          <span data-test="primary">Ana Garcia</span>
          <span slot="end" data-test="meta">9:41</span>
        </ki-list-item>
      </ki-list>
    `);
    const item = list.querySelector('ki-list-item');
    if (!item) {
      throw new Error('ki-list-item fixture missing');
    }
    const parts = itemParts(item);
    const primary = parts.content.querySelector('.primary');
    if (!primary) {
      throw new Error('primary text part missing');
    }
    const endStyle = getComputedStyle(parts.end);
    const startStyle = getComputedStyle(parts.start);

    // MarsUI trail meta: the primary size ramp (body_1 13 / para 20, weight
    // 600) in Text/med_em, right-aligned — never the 16px page default that
    // rendered black-on-black in dark.
    expect(endStyle.fontSize).toBe('13px');
    expect(endStyle.lineHeight).toBe('20px');
    expect(endStyle.fontWeight).toBe('600');
    // Medium emphasis: the meta reads quieter than the primary line.
    expect(endStyle.color).not.toBe(getComputedStyle(primary).color);
    expect(endStyle.textAlign).toBe('end');
    // Leading media takes the same ink as the primary line.
    expect(startStyle.color).toBe(getComputedStyle(primary).color);
    // Slotted content resolves through the part wrappers by inheritance.
    const meta = list.querySelector('[data-test="meta"]');
    const avatar = list.querySelector('[data-test="avatar"]');
    if (!meta || !avatar) {
      throw new Error('slotted fixtures missing');
    }
    expect(getComputedStyle(meta).fontSize).toBe('13px');
    expect(getComputedStyle(meta).color).toBe(endStyle.color);
    expect(getComputedStyle(avatar).color).toBe(startStyle.color);
  });

  it('S3 reserves no space for absent regions on a primary-only item', async () => {
    const list = await mountList('<ki-list><ki-list-item>Storage</ki-list-item></ki-list>');
    const item = list.querySelector('ki-list-item');
    if (!item) {
      throw new Error('ki-list-item fixture missing');
    }
    const parts = itemParts(item);
    const style = getComputedStyle(parts.item);

    expect(parts.start.offsetParent).toBeNull();
    expect(item.shadowRoot?.querySelector('.secondary')?.textContent.trim()).toBe('');
    expect(parts.end.offsetParent).toBeNull();
    expect(Math.round(item.getBoundingClientRect().height)).toBe(
      Math.round(Number.parseFloat(style.minBlockSize)),
    );
    expect(style.gap).toBe(getComputedStyle(parts.item).columnGap);
  });

  it('S3 collapses the text column on a start-and-end-only item', async () => {
    const list = await mountList(
      `<ki-list><ki-list-item><span slot="start">A</span><span slot="end">B</span></ki-list-item></ki-list>`,
    );
    const item = list.querySelector('ki-list-item');
    if (!item) {
      throw new Error('ki-list-item fixture missing');
    }
    expect(itemParts(item).content.hidden).toBe(true);
  });

  it('S3 re-checks region emptiness when a slotted secondary text node changes', async () => {
    const list = await mountList(
      `<ki-list><ki-list-item>Primary<span slot="secondary"> </span></ki-list-item></ki-list>`,
    );
    const item = list.querySelector('ki-list-item');
    if (!item) {
      throw new Error('ki-list-item fixture missing');
    }
    expect(item.classList.contains('has-secondary')).toBe(false);

    const textNode = item.querySelector('[slot="secondary"]')?.firstChild;
    if (textNode) {
      textNode.textContent = 'Updated 2 minutes ago';
    }
    // The re-check runs from a characterData MutationObserver: poll the
    // observable class flip instead of guessing a settle delay.
    await expect.poll(() => item.classList.contains('has-secondary')).toBe(true);
  });

  it('S4 renders an unrecognized variant attribute with the default list appearance', async () => {
    const control = await mountList(`
      <ki-list>
        <ki-list-item>Storage</ki-list-item>
        <ki-list-item>Email<span slot="secondary">ana@onmars.dev</span></ki-list-item>
      </ki-list>
      <ki-list variant="two-line">
        <ki-list-item variant="two-line">Storage</ki-list-item>
        <ki-list-item>Email<span slot="secondary">ana@onmars.dev</span></ki-list-item>
      </ki-list>
    `);
    const foreign = control.parentElement?.querySelector<HTMLElement>('ki-list[variant]');
    if (!foreign) {
      throw new Error('ki-list variant fixture missing');
    }
    const appearance = (list: HTMLElement): Record<string, string | number>[] =>
      [...list.querySelectorAll('ki-list-item')].map((item) => {
        const { item: row } = itemParts(item);
        const style = getComputedStyle(row);
        const rect = item.getBoundingClientRect();
        return {
          color: style.color,
          height: rect.height,
          padding: style.padding,
          text: item.textContent.trim(),
          width: rect.width,
        };
      });

    expect(appearance(foreign)).toEqual(appearance(control));
    expect(appearance(foreign)).toHaveLength(2);
  });

  it('S6 preserves an author-provided role on the list host', async () => {
    const list = await mountList(
      '<ki-list role="presentation"><ki-list-item>A</ki-list-item></ki-list>',
    );
    expect(list.getAttribute('role')).toBe('presentation');
  });

  it('S10 wraps long secondary text and grows without truncation or internal scrolling', async () => {
    const list = await mountList(`
      <ki-list style="inline-size: 16rem">
        <ki-list-item>
          Storage
          <span slot="secondary">This supporting text is intentionally long enough to wrap across multiple visual lines in the available inline size.</span>
        </ki-list-item>
      </ki-list>
    `);
    const item = list.querySelector('ki-list-item');
    if (!item) {
      throw new Error('ki-list-item fixture missing');
    }
    const parts = itemParts(item);
    const style = getComputedStyle(parts.item);

    expect(item.getBoundingClientRect().height).toBeGreaterThan(
      Number.parseFloat(style.minBlockSize),
    );
    expect(parts.content.scrollHeight).toBe(parts.content.clientHeight);
    expect(getComputedStyle(parts.content).overflow).toBe('visible');
    expect(getComputedStyle(parts.content).textOverflow).not.toBe('ellipsis');
  });

  it('has zero axe violations across representative region subsets', async () => {
    await mountList(`
      <ki-list>
        <ki-list-item><span slot="start">A</span>All<span slot="secondary">Detail</span><span slot="end">Now</span></ki-list-item>
        <ki-list-item>Primary only</ki-list-item>
        <ki-list-item><span slot="start">S</span>Start primary</ki-list-item>
        <ki-list-item>Primary secondary<span slot="secondary">Detail</span></ki-list-item>
        <ki-list-item>Primary end<span slot="end">End</span></ki-list-item>
      </ki-list>
    `);

    await expectAccessible(document.querySelector('main') ?? document.body);
  });

  it('S6 exposes one list that OWNS exactly three named list items in the accessibility tree', async () => {
    await mountList(`
      <ki-list id="s6-list">
        <ki-list-item>Email</ki-list-item>
        <ki-list-item>Notifications</ki-list-item>
        <ki-list-item>Storage</ki-list-item>
      </ki-list>
    `);

    // The REAL computed accessibility tree (Playwright ariaSnapshot) — not a
    // read-back of ElementInternals.role, which the platform may silently
    // ignore and which axe/getByRole cannot see. This proves list ownership
    // survives the generic wrapper div between the `list` host and its
    // `listitem` children. The YAML outline is `- list:` then the owned
    // `- listitem:` rows.
    const snapshot = await ariaSnapshot('#s6-list');
    expect(snapshot).toMatch(/^\s*- list:/);
    const listItems = [...snapshot.matchAll(/- listitem:\s*(.+)/g)].map((m) => m[1]?.trim());
    expect(listItems).toEqual(['Email', 'Notifications', 'Storage']);

    await expect.element(page.getByRole('button')).not.toBeInTheDocument();
    await expect.element(page.getByRole('link')).not.toBeInTheDocument();
  });

  it('S5 tabs to a slotted switch while skipping the list and items', async () => {
    const list = await mountList(`
      <ki-list>
        <ki-list-item>
          Email
          <input slot="end" role="switch" aria-label="Email alerts" type="checkbox" tabindex="0" />
        </ki-list-item>
      </ki-list>
    `);
    const control = list.querySelector<HTMLInputElement>('input[role="switch"]');
    if (!control) {
      throw new Error('switch fixture missing');
    }

    await userEvent.keyboard('{Tab}');

    expect(document.activeElement).toBe(control);
  });

  it('S11 operates a slotted switch exactly once from the keyboard', async () => {
    const list = await mountList(`
      <ki-list>
        <ki-list-item>
          Email
          <input slot="end" role="switch" aria-label="Email alerts" type="checkbox" tabindex="0" />
        </ki-list-item>
      </ki-list>
    `);
    const control = list.querySelector<HTMLInputElement>('input[role="switch"]');
    if (!control) {
      throw new Error('switch fixture missing');
    }
    let changes = 0;
    control.addEventListener('change', () => {
      changes += 1;
    });

    control.focus();
    await userEvent.keyboard(' ');

    expect(control.checked).toBe(true);
    expect(changes).toBe(1);
  });

  it('S8 honors a forced dark scheme: the list and its items repaint', async () => {
    const list = await mountList(`
      <ki-list>
        <ki-list-item>Email<span slot="secondary">ana@onmars.dev</span></ki-list-item>
        <ki-list-item>Storage</ki-list-item>
      </ki-list>
    `);

    expect(await repaintedUnderForcedDark(list)).toEqual(
      expect.arrayContaining(['list', 'ki-list-item']),
    );
  });

  it('S7 restyles spacing, separation and text through material3 tokens only', async () => {
    await emulateReducedMotion('reduce');
    try {
      ensureMaterial3Tokens();
      const list = await mountList(`
        <ki-list>
          <ki-list-item>
            Email
            <span slot="secondary">ana@onmars.dev</span>
          </ki-list-item>
          <ki-list-item>Storage</ki-list-item>
        </ki-list>
      `);
      document.documentElement.setAttribute('data-ki-theme', 'material3');
      await settle();
      const firstItem = list.querySelector('ki-list-item');
      if (!firstItem) {
        throw new Error('ki-list-item fixture missing');
      }
      const parts = itemParts(firstItem);
      const listPart = list.shadowRoot?.querySelector<HTMLElement>('[part="list"]');
      if (!listPart) {
        throw new Error('list part missing');
      }
      const primary = parts.content.querySelector('.primary');
      if (!primary) {
        throw new Error('primary text part missing');
      }

      expect(getComputedStyle(listPart).gap).toBe('0px');
      expect(getComputedStyle(listPart).padding).toBe('0px');
      expect(getComputedStyle(listPart).borderRadius).toBe('0px');
      expect(getComputedStyle(firstItem).borderBlockEndWidth).toBe('1px');
      expect(getComputedStyle(parts.item).paddingInlineStart).toBe('16px');
      expect(getComputedStyle(parts.item).columnGap).toBe('16px');
      expect(getComputedStyle(primary).fontWeight).toBe('400');
    } finally {
      document.documentElement.removeAttribute('data-ki-theme');
      await emulateReducedMotion(null);
    }
  });

  it.each(['ltr', 'rtl'] as const)('S13 aligns the visible trailing content in %s', async (dir) => {
    await emulateReducedMotion('reduce');
    try {
      const list = await mountList(`
        <ki-list dir="${dir}">
          <ki-list-item>Alerts<ki-switch slot="end" aria-label="Alerts"></ki-switch></ki-list-item>
          <ki-list-item>Inbox<ki-badge slot="end">4</ki-badge></ki-list-item>
          <ki-list-item>Last synced<span slot="end">Today</span></ki-list-item>
        </ki-list>
      `);
      await expect.element(page.getByRole('switch', { name: 'Alerts' })).toBeVisible();
      const end = dir === 'rtl' ? 'left' : 'right';
      const measured = [...list.querySelectorAll('ki-list-item')].map((item) => {
        const child = item.querySelector('[slot="end"]');
        const visible = child?.matches('ki-switch')
          ? child.shadowRoot?.querySelector('[part="track"]')
          : child;
        if (!visible) throw new Error('Missing trailing content');
        const rowEnd = itemParts(item).item.getBoundingClientRect()[end];
        const contentEnd = visible.getBoundingClientRect()[end];
        return dir === 'rtl' ? contentEnd - rowEnd : rowEnd - contentEnd;
      });
      expect(measured).toHaveLength(3);
      for (const inset of measured) expect(inset).toBeCloseTo(8);
    } finally {
      await emulateReducedMotion(null);
    }
  });

  it('S9 keeps start leading and end trailing under RTL', async () => {
    const main = cleanup();
    document.documentElement.setAttribute('dir', 'rtl');
    main.innerHTML = `
      <ki-list>
        <ki-list-item>
          <span slot="start" data-test="icon">I</span>
          <span data-test="text">Storage</span>
          <span slot="end" data-test="timestamp">9:41</span>
        </ki-list-item>
      </ki-list>
    `;
    await settle();
    const icon = main.querySelector('[data-test="icon"]');
    const text = main.querySelector('[data-test="text"]');
    const timestamp = main.querySelector('[data-test="timestamp"]');

    expect(icon?.getBoundingClientRect().left).toBeGreaterThan(
      text?.getBoundingClientRect().left ?? 0,
    );
    expect(timestamp?.getBoundingClientRect().left).toBeLessThan(
      text?.getBoundingClientRect().left ?? 0,
    );
  });
});

it('S14 uses the onmars card surface', async () => {
  const host = await mountList('<ki-list><ki-list-item>Reviewer</ki-list-item></ki-list>');
  await expect.poll(() => host.shadowRoot?.querySelector('[part="list"]')).toBeTruthy();
  const styles = getComputedStyle(required(host.shadowRoot?.querySelector('[part="list"]')));
  const witness = document.createElement('span');
  witness.style.cssText = 'background:var(--ki-card-bg);border-color:var(--ki-outline-low-em)';
  host.append(witness);
  const paint = getComputedStyle(witness);
  expect(styles.backgroundColor).toBe(paint.backgroundColor);
  expect(styles.borderTopColor).toBe(paint.borderTopColor);
  expect(styles.borderTopWidth).toBe('1px');
});

it('S1 allows the list frame to be themed independently from cards', async () => {
  const list = await mountList('<ki-list><ki-list-item>Report</ki-list-item></ki-list>');
  list.style.setProperty('--ki-list-border-color', 'rgb(85, 90, 95)');
  list.style.setProperty('--ki-card-border-color', 'rgb(25, 30, 35)');
  const frame = required(list.shadowRoot?.querySelector('[part="list"]'));
  expect(getComputedStyle(frame).borderBlockStartColor).toBe('rgb(85, 90, 95)');
});

it('S14 draws the Material 3 list frame in increased contrast', async () => {
  ensureMaterial3Tokens();
  const list = await mountList('<ki-list><ki-list-item>Report</ki-list-item></ki-list>');
  const root = document.documentElement;
  try {
    root.setAttribute('data-ki-theme', 'material3');
    const frame = required(list.shadowRoot?.querySelector('[part="list"]'));
    expect(getComputedStyle(frame).borderBlockStartWidth).toBe('0px');
    root.setAttribute('data-ki-contrast', 'more');
    expect(getComputedStyle(frame).borderBlockStartWidth).toBe('1px');
  } finally {
    root.removeAttribute('data-ki-contrast');
    root.removeAttribute('data-ki-theme');
  }
});
