// @spec:008-ki-switch
// @spec:006-ki-checkbox
// @spec:007-ki-radio-group
// @spec:002-ki-button
import { afterEach, describe, expect, it } from 'vitest';
import { byPart, findDeep, installKimen, THEMES, themeDocument, uninstallKimen } from './modes';
import { whenRendered } from './rendered';

const choices = [
  ['S35 switch', '<ki-switch>Email notifications</ki-switch>'],
  ['S28 checkbox', '<ki-checkbox>Email notifications</ki-checkbox>'],
  ['S35 radio', '<ki-radio value="email">Email notifications</ki-radio>'],
] as const;

const buttonCases = [
  ['S38 button at 18px/1.6', '<ki-button size="xs">Save</ki-button>', '18px/1.6'],
  [
    'S38 button link at 18px/1.6',
    '<ki-button size="xs" href="#saved">Save</ki-button>',
    '18px/1.6',
  ],
  ['button at 24px/2', '<ki-button>Save</ki-button>', '24px/2'],
  ['copy button at 24px/2', '<ki-copy-button value="Saved">Copy</ki-copy-button>', '24px/2'],
  ['icon button at 24px/2', '<ki-icon-button label="Close"></ki-icon-button>', '24px/2'],
] as const;

const blockCases = [
  ['badge', '<ki-badge size="sm">New</ki-badge>', byPart('badge')],
  [
    'spinner',
    '<ki-spinner label="Loading"></ki-spinner>',
    (el: HTMLElement) => el.getAttribute('role') === 'status',
  ],
  ['AI label', '<ki-ai-label></ki-ai-label>', byPart('label')],
  [
    'AI label with explanation',
    '<ki-ai-label explanation="Generated text"></ki-ai-label>',
    byPart('trigger'),
  ],
  ['select', '<ki-select aria-label="Channel"></ki-select>', byPart('trigger')],
] as const;

const height = (el: Element): number => el.getBoundingClientRect().height;
const width = (el: Element): number => el.getBoundingClientRect().width;

async function render(markup: string, font: string): Promise<HTMLDivElement> {
  const fixture = document.createElement('div');
  fixture.style.font = `${font} serif`;
  fixture.innerHTML = markup;
  document.body.append(fixture);
  await whenRendered(fixture);
  return fixture;
}

function expectControlHeight(host: Element, control: Element, context: string): void {
  expect(height(control), context).toBeGreaterThan(0);
  expect(height(host), context).toBeCloseTo(height(control), 1);
}

afterEach(() => {
  document.body.replaceChildren();
  document.documentElement.removeAttribute('data-ki-theme');
  document.documentElement.removeAttribute('data-ki-color-scheme');
});

describe.each(THEMES)('%s controls on a page with a larger font', (theme) => {
  async function withTheme(run: () => Promise<void>): Promise<void> {
    try {
      await installKimen();
      themeDocument(theme, 'light');
      await run();
    } finally {
      await uninstallKimen();
    }
  }

  it.each(choices)('%s measures its labeled control row', async (name, markup) => {
    await withTheme(async () => {
      const fixture = await render(
        `<div>${markup}</div><div>${markup}</div><div style="display:flex">${markup}</div><div style="display:grid">${markup}</div>`,
        '18px/1.6',
      );
      const [inline, block, flex, grid] = Array.from(
        fixture.children,
        (row) => row.firstElementChild,
      );
      if (!inline || !(block instanceof HTMLElement) || !flex || !grid) {
        throw new Error('Missing layout fixtures');
      }
      block.style.display = 'block';
      const control = (host: Element): HTMLElement =>
        findDeep(host, (el) => el.localName === 'label');

      for (const [layout, host] of [
        ['inline', inline],
        ['block', block],
        ['flex', flex],
        ['grid', grid],
      ] as const) {
        expectControlHeight(host, control(host), `${name} in ${layout} layout`);
      }

      if (block.matches('ki-checkbox, ki-radio')) {
        expect(width(control(block))).toBeCloseTo(width(control(inline)), 1);
        expect(width(block)).toBeGreaterThan(width(control(block)));
      }
    });
  });

  it.each(choices)(
    '%s preserves its inline label alignment in running text',
    async (name, markup) => {
      await withTheme(async () => {
        // A zero-height inline block exposes the baseline of the line it sits on.
        const marker = '<span style="display:inline-block;inline-size:0;block-size:0"></span>';
        const fixture = await render(`Before ${marker}${markup} after`, '24px/3');
        const [paragraphBaseline, host] = fixture.children;
        if (!paragraphBaseline || !host?.shadowRoot) throw new Error('Missing inline fixture');
        const row = host.shadowRoot.querySelector<HTMLElement>(
          host.matches('ki-switch') ? '.base' : 'label',
        );
        if (!row) throw new Error('Missing control row');
        const label = findDeep(host, byPart('label'));
        const baselineOffset = () =>
          label.getBoundingClientRect().top - paragraphBaseline.getBoundingClientRect().top;

        expect(height(fixture), name).toBeCloseTo(72, 1);
        const fixedOffset = baselineOffset();
        row.style.display = 'inline-flex';
        expect(fixedOffset, name).toBeCloseTo(baselineOffset(), 1);
      });
    },
  );

  it.each(buttonCases)('%s measures its visible button', async (name, markup, font) => {
    await withTheme(async () => {
      const fixture = await render(
        `<div>${markup}</div><div style="display:flex">${markup}</div>`,
        font,
      );
      const [block, flex] = Array.from(fixture.children, (row) => row.firstElementChild);
      if (!(block instanceof HTMLElement) || !flex) throw new Error('Missing button fixtures');
      block.style.display = 'block';

      expectControlHeight(block, findDeep(block, byPart('button')), `${name} as a block`);
      expectControlHeight(flex, findDeep(flex, byPart('button')), `${name} as a flex item`);
    });
  });

  it.each(buttonCases)(
    '%s stays inside a button-height scroll container',
    async (_name, markup, font) => {
      await withTheme(async () => {
        const fixture = await render(markup, font);
        const host = fixture.firstElementChild;
        if (!(host instanceof HTMLElement)) throw new Error('Missing button fixture');
        host.style.display = 'block';
        const buttonHeight = height(findDeep(host, byPart('button')));
        fixture.style.position = 'relative';
        fixture.style.overflow = 'auto';
        fixture.style.blockSize = `${String(buttonHeight)}px`;

        expect(buttonHeight).toBeGreaterThan(0);
        expect(fixture.scrollHeight).toBe(Math.round(buttonHeight));
      });
    },
  );

  it.each(blockCases)(
    '%s measures its visible control with a block host',
    async (name, markup, isControl) => {
      await withTheme(async () => {
        const fixture = await render(markup, '18px/1.6');
        const host = fixture.firstElementChild;
        if (!(host instanceof HTMLElement)) throw new Error('Missing block fixture');
        host.style.display = 'block';

        expectControlHeight(host, findDeep(host, isControl), name);
      });
    },
  );

  it.each([
    ['the width token', '--ki-button-inline-size:100%', 600],
    ['an explicit host width', 'inline-size:300px', 300],
  ])('fills a labeled copy button sized through %s', async (_name, style, expectedWidth) => {
    await withTheme(async () => {
      const fixture = await render(
        `<div style="inline-size:600px"><ki-copy-button style="${style}" value="Saved">Copy</ki-copy-button></div>`,
        '16px/normal',
      );
      const host = fixture.querySelector('ki-copy-button');
      if (!host) throw new Error('Missing copy button fixture');

      expect(width(host)).toBeCloseTo(expectedWidth, 1);
      expect(width(findDeep(host, byPart('button')))).toBeCloseTo(width(host), 1);
    });
  });

  it.each(['', 'help-text="Choose a notification channel"'])(
    'measures a labeled block select with attributes %j',
    async (attributes) => {
      await withTheme(async () => {
        const fixture = await render(
          `<ki-select style="display:block" label="Channel" ${attributes}></ki-select>`,
          '18px/1.6',
        );
        const host = fixture.firstElementChild;
        if (!host) throw new Error('Missing select fixture');
        const label = findDeep(host, byPart('label'));
        const trigger = findDeep(host, byPart('trigger'));
        const helpHeight = attributes ? height(findDeep(host, byPart('help'))) : 0;

        expect(height(label)).toBeGreaterThan(0);
        expect(height(host)).toBeCloseTo(height(label) + height(trigger) + helpHeight, 1);
      });
    },
  );

  it('centers a bare switch in the list end slot', async () => {
    await withTheme(async () => {
      const fixture = await render(
        '<ki-list><ki-list-item>Alerts<ki-switch slot="end" aria-label="Alerts"></ki-switch></ki-list-item></ki-list>',
        '16px/normal',
      );
      const item = fixture.querySelector('ki-list-item');
      if (!item) throw new Error('Missing list item');
      const row = findDeep(item, byPart('item')).getBoundingClientRect();
      const track = findDeep(item, byPart('track')).getBoundingClientRect();

      expect(track.top + track.height / 2).toBeCloseTo(row.top + row.height / 2, 0);
    });
  });

  it('keeps checkbox and radio group rows at their labeled control height', async () => {
    await withTheme(async () => {
      const fixture = await render(
        `<ki-checkbox-group label="Notifications"><ki-checkbox value="email">Email</ki-checkbox><ki-checkbox value="sms">SMS</ki-checkbox></ki-checkbox-group>
         <ki-radio-group label="Notifications"><ki-radio value="email">Email</ki-radio><ki-radio value="sms">SMS</ki-radio></ki-radio-group>`,
        '18px/1.6',
      );
      const options = fixture.querySelectorAll('ki-checkbox, ki-radio');
      expect(options).toHaveLength(4);
      for (const option of options) {
        expectControlHeight(
          option,
          findDeep(option, (el) => el.localName === 'label'),
          option.localName,
        );
      }
    });
  });
});
