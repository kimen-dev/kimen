import { expectTextWeight } from '../../../browser-tests/design-rules';
import { requireForcedColorsQuery } from '../../../browser-tests/suite-applicability';
// @spec:130-ki-markdown
import tokensCss from '@kimen/tokens/css?raw';
import pageCss from '@kimen/tokens/css/base?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { commands, page, server, userEvent } from 'vitest/browser';

import { expectAccessible, parkPointer } from '../../../browser-tests/axe';
import { defineCustomElement as defineCheckbox } from '../../../dist/components/ki-checkbox.js';
import { defineCustomElement as defineCodeBlock } from '../../../dist/components/ki-code-block.js';
import { defineCustomElement as defineDivider } from '../../../dist/components/ki-divider.js';
import { defineCustomElement as defineLink } from '../../../dist/components/ki-link.js';
import { defineCustomElement as defineMarkdown } from '../../../dist/components/ki-markdown.js';
import { defineCustomElement as defineNote } from '../../../dist/components/ki-note.js';
import { markdownBlocksExample, validationExample } from './gallery';

const styles = document.createElement('style');
const fixture = document.createElement('main');
const browser = commands as unknown as {
  ariaSnapshot: (selector: string) => Promise<string>;
  emulateForcedColors: (value: 'active' | null) => Promise<void>;
  emulateReducedMotion: (value: 'reduce' | null) => Promise<void>;
};
const imageUrl = new URL('../ki-image/fixtures/hills.svg?no-inline', import.meta.url).href;

beforeAll(() => {
  defineCheckbox();
  defineCodeBlock();
  defineDivider();
  defineLink();
  defineNote();
  defineMarkdown();
  styles.textContent = `${tokensCss}\n${pageCss}`;
  document.head.append(styles);
  document.body.append(fixture);
});

afterEach(async () => {
  fixture.removeAttribute('dir');
  fixture.replaceChildren();
  await parkPointer();
});

afterAll(() => {
  fixture.remove();
  styles.remove();
});

function mount(source: string, streaming = false) {
  const host = document.createElement('ki-markdown');
  const text = document.createTextNode(source);
  host.append(text);
  host.toggleAttribute('streaming', streaming);
  fixture.append(host);
  return { host, text };
}

function required<T extends Element>(element: T | null | undefined, name: string): T {
  if (!element) throw new Error(`Missing ${name}`);
  return element;
}

function keyboardStart(): HTMLInputElement {
  const input = document.createElement('input');
  input.setAttribute('aria-label', 'Before answer');
  fixture.prepend(input);
  return input;
}

function makeTabbableInMacWebKit(control: HTMLElement): void {
  if (server.browser === 'webkit' && server.platform === 'darwin') control.tabIndex = 0;
}

function expectVisibleFocus(control: HTMLElement): void {
  expect(control.matches(':focus-visible')).toBe(true);
  const paint = getComputedStyle(control);
  expect(paint.outlineStyle).toBe('solid');
  expect(Number.parseFloat(paint.outlineWidth)).toBeGreaterThan(0);
}

it('the formatted answer links to the published form example', async () => {
  mount(validationExample);
  await expect
    .element(page.getByRole('link', { name: 'Read the field guide (opens in a new tab)' }))
    .toHaveAttribute('href', 'https://kimen.dev/docs/components/input/#in-a-form');
});

it('S1 reads direct text and gives src-text precedence, including an empty source', async () => {
  const { host, text } = mount('# Workspace');
  const workspace = page.getByRole('heading', { level: 3, name: 'Workspace' });
  await expect.element(workspace).toBeVisible();

  host.setAttribute('src-text', '# Release');
  await expect.element(page.getByRole('heading', { level: 3, name: 'Release' })).toBeVisible();
  await expect.element(workspace).not.toBeInTheDocument();

  host.setAttribute('src-text', '');
  await expect.element(page.getByRole('heading')).not.toBeInTheDocument();

  text.data = '# Roadmap';
  host.removeAttribute('src-text');
  await expect.element(page.getByRole('heading', { level: 3, name: 'Roadmap' })).toBeVisible();
});

it('S1 clamps shifted headings at level six and supports an offset of zero', async () => {
  const { host } = mount('# Workspace\n\n###### Details');
  await expect.element(page.getByRole('heading', { level: 3, name: 'Workspace' })).toBeVisible();
  await expect.element(page.getByRole('heading', { level: 6, name: 'Details' })).toBeVisible();

  host.setAttribute('heading-offset', '0');
  await expect.element(page.getByRole('heading', { level: 1, name: 'Workspace' })).toBeVisible();
});

it('S2 preserves raw markup and rejected destinations as text and follows a fragment', async () => {
  const raw = '<section data-markdown-example>Literal snippet</section>';
  const { host } = mount(
    `${raw}\n\n[Rejected](data:text/plain,example) and [Read details](#md-details).`,
  );
  const target = document.createElement('section');
  target.id = 'md-details';
  target.textContent = 'Details';
  fixture.append(target);

  await expect.element(page.getByText(raw, { exact: true })).toBeVisible();
  await expect.element(page.getByText('Rejected', { exact: false })).toBeVisible();
  await expect.element(page.getByRole('link', { name: 'Rejected' })).not.toBeInTheDocument();
  expect(host.shadowRoot?.querySelector('[data-markdown-example]')).toBeNull();

  const url = location.href;
  try {
    await page.getByRole('link', { name: 'Read details' }).click();
    await expect.poll(() => location.hash).toBe('#md-details');
  } finally {
    history.replaceState(history.state, '', url);
  }
});

it('S2 keeps markup inert in alert markers, alert bodies and task labels', async () => {
  const flag = 'kiMarkdownInjected';
  const payload = `<img src="data:," onerror="globalThis.${flag}=1">`;
  const { host } = mount(
    [
      `> [!<img/src=x/onerror=globalThis.${flag}=1>]`,
      '> Quoted body.',
      '',
      '> [!TIP]',
      `> ${payload} Tip body.`,
      '',
      `- [ ] Task ${payload} label`,
    ].join('\n'),
  );
  await expect.element(page.getByText('Quoted body.', { exact: true })).toBeVisible();
  await expect.element(page.getByText(`${payload} Tip body.`, { exact: true })).toBeVisible();
  await expect
    .element(page.getByRole('checkbox', { name: `Task ${payload} label`, exact: true }))
    .toBeDisabled();
  expect(host.shadowRoot?.querySelector('img, script, [onerror]')).toBeNull();
  expect(host.shadowRoot?.querySelector('blockquote')?.textContent.trim()).toBe('Quoted body.');
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(Reflect.get(globalThis, flag)).toBeUndefined();
});

it('S3 keeps only absolute links and images from the guarded origin', async () => {
  const localImage = new URL(imageUrl);
  const outsideImage = new URL(imageUrl);
  // Browsers block port 1 even if a regression creates the image element.
  outsideImage.port = '1';
  const relativeImage = `${localImage.pathname}${localImage.search}`;
  const host = document.createElement('ki-markdown');
  host.setAttribute('data-ki-markdown-origins', JSON.stringify([localImage.origin]));
  host.setAttribute('allow-images', '');
  host.textContent = [
    `[Allowed guide](${localImage.origin}/guide)`,
    `[Outside guide](${outsideImage.origin}/guide)`,
    '[Relative guide](/guide)',
    `![Allowed image](${localImage.href})`,
    `![Outside image](${outsideImage.href})`,
    `![Relative image](${relativeImage})`,
  ].join('\n\n');
  fixture.append(host);

  await expect.element(page.getByRole('link', { name: 'Allowed guide' })).toBeVisible();
  await expect.element(page.getByRole('img', { name: 'Allowed image' })).toBeVisible();
  await expect.element(page.getByText('Outside guide', { exact: true })).toBeVisible();
  await expect.element(page.getByText('Relative guide', { exact: true })).toBeVisible();
  await expect.element(page.getByText('Outside image', { exact: true })).toBeVisible();
  await expect.element(page.getByText('Relative image', { exact: true })).toBeVisible();
  expect(host.shadowRoot?.querySelectorAll('ki-link')).toHaveLength(1);
  expect(host.shadowRoot?.querySelectorAll('img')).toHaveLength(1);
});

it('S4 keeps the same open code block and preserves an earlier focused link', async () => {
  const { host, text } = mount('[Details](#details)\n\n```ts\nconst count', true);
  await expect.element(page.getByRole('link', { name: 'Details' })).toBeVisible();
  await expect.element(page.getByRole('group', { name: 'TypeScript' })).toBeVisible();
  const code = required(host.shadowRoot?.querySelector('ki-code-block'), 'CodeBlock');
  const link = required(host.shadowRoot?.querySelector('ki-link'), 'Link');
  const anchor = required(link.shadowRoot?.querySelector('a'), 'native link');
  await expect.poll(() => code.shadowRoot?.querySelector('code')?.textContent).toBe('const count');
  anchor.focus();

  text.appendData(' = 3;\n```\n\nDone.');
  await expect.element(page.getByText('Done.', { exact: true })).toBeVisible();
  expect(host.shadowRoot?.querySelector('ki-code-block')).toBe(code);
  await expect
    .poll(() => code.shadowRoot?.querySelector('code')?.textContent.trimEnd())
    .toBe('const count = 3;');
  expect(link.shadowRoot?.activeElement).toBe(anchor);
});

it('S4 confirms a table delimiter and keeps the table and its existing cells as a row grows', async () => {
  const { host, text } = mount('| Control | Validates |\n| --- | ---', true);
  await expect.element(page.getByText(/Control.*Validates/u)).toBeVisible();
  await expect.element(page.getByRole('table')).not.toBeInTheDocument();

  text.appendData(' |\n| Email |');
  await expect.element(page.getByRole('cell', { name: 'Email' })).toBeVisible();
  const table = required(host.shadowRoot?.querySelector('table'), 'table');
  const firstCell = required(table.tBodies.item(0)?.rows.item(0)?.cells.item(0), 'first data cell');

  text.appendData(' Yes |');
  await expect.element(page.getByRole('cell', { name: 'Yes' })).toBeVisible();
  expect(host.shadowRoot?.querySelector('table')).toBe(table);
  expect(table.tBodies.item(0)?.rows.item(0)?.cells.item(0)).toBe(firstCell);
});

it('S6 loads only opted-in, allowed images and preserves alternative text for all others', async () => {
  const { host } = mount(
    `![Green hills](${imageUrl})\n\n![Unavailable](data:image/png;base64,AA==)`,
  );
  await expect.element(page.getByText('Green hills', { exact: true })).toBeVisible();
  await expect.element(page.getByRole('img')).not.toBeInTheDocument();

  host.setAttribute('allow-images', '');
  await expect.element(page.getByRole('img', { name: 'Green hills' })).toBeVisible();
  await expect.element(page.getByText('Unavailable', { exact: true })).toBeVisible();
  await expect.element(page.getByRole('img', { name: 'Unavailable' })).not.toBeInTheDocument();
  const image = required(host.shadowRoot?.querySelector('img'), 'native image');
  await expect.poll(() => image.naturalWidth).toBeGreaterThan(0);
  expect(image.referrerPolicy).toBe('no-referrer');
});

it('S7 reaches the native link, copy control and code region in order with visible focus', async () => {
  const start = keyboardStart();
  // A sample wider than the answer scrolls, so its code area is a Tab stop.
  const wide = `const count = [${Array.from({ length: 40 }, (_, index) => String(index)).join(', ')}];`;
  const { host } = mount(`[Details](#details)\n\n\`\`\`ts\n${wide}\n\`\`\``);
  await expect.element(page.getByRole('link', { name: 'Details' })).toBeVisible();
  await expect.element(page.getByRole('button', { name: 'Copy code' })).toBeVisible();
  const link = required(host.shadowRoot?.querySelector('ki-link'), 'Link');
  const code = required(host.shadowRoot?.querySelector('ki-code-block'), 'CodeBlock');
  const anchor = required(link.shadowRoot?.querySelector('a'), 'native link');
  const copy = required(code.shadowRoot?.querySelector('ki-copy-button'), 'CopyButton');
  const button = required(copy.shadowRoot?.querySelector('button'), 'native copy button');
  const region = required(code.shadowRoot?.querySelector('pre'), 'native code region');
  await expect.poll(() => region.getAttribute('tabindex')).toBe('0');
  makeTabbableInMacWebKit(anchor);
  makeTabbableInMacWebKit(button);

  start.focus();
  await userEvent.tab();
  expect(link.shadowRoot?.activeElement).toBe(anchor);
  expectVisibleFocus(anchor);

  await userEvent.tab();
  expect(copy.shadowRoot?.activeElement).toBe(button);
  expectVisibleFocus(button);

  await userEvent.tab();
  expect(code.shadowRoot?.activeElement).toBe(region);
  expectVisibleFocus(region);
});

it('S8 exposes headings, list state, table headers and accessible names and passes axe', async () => {
  fixture.innerHTML = '<h1>Documentation</h1><h2>Answer</h2>';
  const { host } = mount(
    [
      '# Workspace',
      '- [x] Configure email\n- [ ] Validate form',
      '| Control | Validates |\n| --- | --- |\n| Input | Yes |',
      '[Source](https://example.com/docs)',
      '```ts\nconst count = 3;\n```',
    ].join('\n\n'),
  );
  await expect.element(page.getByRole('heading', { level: 3, name: 'Workspace' })).toBeVisible();
  await expect.element(page.getByRole('list')).toBeVisible();
  await expect.element(page.getByRole('checkbox', { checked: true })).toBeDisabled();
  await expect.element(page.getByRole('checkbox', { checked: false })).toBeDisabled();
  await expect.element(page.getByRole('columnheader', { name: 'Control' })).toBeVisible();
  await expect.element(page.getByRole('cell', { name: 'Input' })).toBeVisible();
  await expect
    .element(page.getByRole('link', { name: 'Source (opens in a new tab)', exact: true }))
    .toBeVisible();
  const code = required(host.shadowRoot?.querySelector('ki-code-block'), 'CodeBlock');
  await expect
    .poll(() => code.shadowRoot?.querySelector('figure')?.getAttribute('aria-label'))
    .toBe('TypeScript');
  const figure = required(code.shadowRoot?.querySelector('figure'), 'code figure');
  const region = required(code.shadowRoot?.querySelector('pre'), 'native code region');
  expect(region.getAttribute('aria-label')).toBe('TypeScript');
  expect(figure.hasAttribute('aria-labelledby')).toBe(false);
  expect(region.hasAttribute('aria-labelledby')).toBe(false);
  await expect.element(page.getByRole('group', { name: 'TypeScript' })).toBeVisible();
  const link = required(host.shadowRoot?.querySelector('ki-link'), 'external Link');
  const anchor = required(link.shadowRoot?.querySelector('a'), 'native external link');
  expect(anchor.target).toBe('_blank');
  expect(anchor.relList.contains('noopener')).toBe(true);
  const tree = await browser.ariaSnapshot('main');
  expect(tree).toContain('heading "Workspace" [level=3]');
  expect(tree).toContain('columnheader "Control"');
  expect(tree).toContain('figure "TypeScript"');
  await expectAccessible(fixture);
});

it('S9 paints inline code with the consumer-assigned fill', async () => {
  const { host } = mount('Use `pnpm test` to verify.');
  host.style.setProperty('--ki-markdown-inline-code-bg', 'rgb(216, 235, 244)');

  await expect.element(page.getByText('pnpm test', { exact: true })).toBeVisible();
  const code = required(host.shadowRoot?.querySelector('code'), 'inline code');
  expect(getComputedStyle(code).backgroundColor).toBe('rgb(216, 235, 244)');
});

it.for(['default colors', 'forced colors'])(
  'S10 keeps visible keyboard focus and updates without animation in %s',
  async (colors, context) => {
    const start = keyboardStart();
    const { host, text } = mount('[Details](#details)', true);
    try {
      await browser.emulateReducedMotion('reduce');
      await expect.poll(() => matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(true);
      if (colors === 'forced colors') {
        await browser.emulateForcedColors('active');
        await requireForcedColorsQuery(context);
      }
      await expect.element(page.getByRole('link', { name: 'Details' })).toBeVisible();
      const link = required(host.shadowRoot?.querySelector('ki-link'), 'Link');
      const anchor = required(link.shadowRoot?.querySelector('a'), 'native link');
      const content = required(host.shadowRoot?.querySelector('[part~="content"]'), 'content part');
      makeTabbableInMacWebKit(anchor);
      start.focus();
      await userEvent.tab();
      expectVisibleFocus(anchor);
      expect(getComputedStyle(anchor).textDecorationLine).toBe('underline');

      text.appendData('\n\nMore details.');
      await expect.element(page.getByText('More details.', { exact: true })).toBeVisible();
      expect(link.shadowRoot?.activeElement).toBe(anchor);
      expect(content.getAnimations({ subtree: true })).toEqual([]);
      expect(anchor.getAnimations()).toEqual([]);
    } finally {
      await browser.emulateForcedColors(null);
      await browser.emulateReducedMotion(null);
    }
  },
);

it('S11 puts the quote border and indent on the right in RTL', async () => {
  fixture.dir = 'rtl';
  const { host } = mount('> Enter a workspace name.');
  await expect.element(page.getByText('Enter a workspace name.', { exact: true })).toBeVisible();
  const quote = required(host.shadowRoot?.querySelector('blockquote'), 'blockquote');
  const paint = getComputedStyle(quote);
  expect(paint.direction).toBe('rtl');
  expect(paint.borderRightStyle).toBe('solid');
  expect(Number.parseFloat(paint.borderRightWidth)).toBeGreaterThan(0);
  expect(Number.parseFloat(paint.borderLeftWidth)).toBe(0);
  expect(Number.parseFloat(paint.paddingRight)).toBeGreaterThan(
    Number.parseFloat(paint.paddingLeft),
  );
});

it('S13 renders inline semantics and routes note text through Kimen Note', async () => {
  const { host } = mount(
    '**Required**, ~~deprecated~~ and `--check`.\n\n> [!NOTE]\n> Check your settings.',
  );
  await expect.element(page.getByText('Check your settings.', { exact: true })).toBeVisible();
  expect(host.shadowRoot?.querySelector('strong')?.textContent).toBe('Required');
  expect(host.shadowRoot?.querySelector('del')?.textContent).toBe('deprecated');
  expect(host.shadowRoot?.querySelector('code')?.textContent).toBe('--check');
  const note = required(host.shadowRoot?.querySelector('ki-note'), 'Note');
  await expect
    .poll(() => note.shadowRoot?.querySelector('[part~="message"]'))
    .toBeInstanceOf(HTMLElement);
  expect(note.textContent.trim()).toBe('Check your settings.');
});

it('S14 paints read-only task checkboxes with the Checkbox rest tokens', async () => {
  try {
    await browser.emulateReducedMotion('reduce');
    const { host } = mount(markdownBlocksExample);
    host.style.setProperty('--ki-checkbox-control-size', '22px');
    host.style.setProperty('--ki-checkbox-border-width', '3px');
    host.style.setProperty('--ki-checkbox-radius', '4px');
    host.style.setProperty('--ki-checkbox-checked-rest-bg', 'rgb(24, 75, 98)');
    host.style.setProperty('--ki-checkbox-checked-rest-border', 'rgb(18, 56, 74)');
    host.style.setProperty('--ki-checkbox-checked-rest-fg', 'rgb(230, 244, 250)');
    host.style.setProperty('--ki-checkbox-unchecked-rest-bg', 'rgb(245, 249, 252)');
    host.style.setProperty('--ki-checkbox-unchecked-rest-border', 'rgb(70, 103, 121)');

    await expect
      .element(page.getByRole('checkbox', { name: 'Label each field', checked: true }))
      .toBeDisabled();
    await expect
      .element(page.getByRole('checkbox', { name: 'Explain each error', checked: false }))
      .toBeDisabled();
    const checked = required(
      host.shadowRoot?.querySelector<HTMLInputElement>('input:checked'),
      'completed task',
    );
    const pending = required(
      host.shadowRoot?.querySelector<HTMLInputElement>('input:not(:checked)'),
      'pending task',
    );
    const check = required(checked.parentElement?.querySelector('svg'), 'check glyph');
    const completedPaint = getComputedStyle(checked);
    const pendingPaint = getComputedStyle(pending);
    expect(completedPaint.appearance).toBe('none');
    expect(completedPaint.inlineSize).toBe('22px');
    expect(completedPaint.blockSize).toBe('22px');
    expect(completedPaint.borderBlockStartWidth).toBe('3px');
    expect(completedPaint.borderStartStartRadius).toBe('4px');
    expect(completedPaint.backgroundColor).toBe('rgb(24, 75, 98)');
    expect(completedPaint.borderBlockStartColor).toBe('rgb(18, 56, 74)');
    expect(getComputedStyle(check).color).toBe('rgb(230, 244, 250)');
    expect(getComputedStyle(check).strokeWidth).toBe('3px');
    expect(pendingPaint.backgroundColor).toBe('rgb(245, 249, 252)');
    expect(pendingPaint.borderBlockStartColor).toBe('rgb(70, 103, 121)');
    expect(pending.parentElement?.querySelector('svg')).toBeNull();
    checked.click();
    pending.click();
    expect(checked.checked).toBe(true);
    expect(pending.checked).toBe(false);
  } finally {
    await browser.emulateReducedMotion(null);
  }
});

it('S14 paints each task box like a Kimen Checkbox at rest in the same state', async () => {
  try {
    await browser.emulateReducedMotion('reduce');
    const { host } = mount(markdownBlocksExample);
    const reference = document.createElement('div');
    reference.innerHTML =
      '<ki-checkbox checked>Label each field</ki-checkbox><ki-checkbox>Explain each error</ki-checkbox>';
    fixture.append(reference);
    await expect.poll(() => reference.querySelectorAll('ki-checkbox[checked]').length).toBe(1);
    await expect
      .poll(
        () =>
          Array.from(reference.querySelectorAll('ki-checkbox'), (box) =>
            box.shadowRoot?.querySelector('[part="control"]'),
          ).filter(Boolean).length + (host.shadowRoot?.querySelectorAll('input').length ?? 0),
      )
      .toBe(4);
    const [checkedBox, pendingBox] = Array.from(reference.querySelectorAll('ki-checkbox'), (box) =>
      required(box.shadowRoot?.querySelector<HTMLElement>('[part="control"]'), 'Checkbox control'),
    );
    const checkedMark = required(
      checkedBox?.querySelector<SVGElement>('.mark-check'),
      'Checkbox check mark',
    );
    const checked = required(
      host.shadowRoot?.querySelector<HTMLInputElement>('input:checked'),
      'completed task',
    );
    const pending = required(
      host.shadowRoot?.querySelector<HTMLInputElement>('input:not(:checked)'),
      'pending task',
    );
    const check = required(checked.parentElement?.querySelector('svg'), 'task check glyph');
    const box = (element: Element) => {
      const paint = getComputedStyle(element);
      const { width, height } = element.getBoundingClientRect();
      return {
        width,
        height,
        borderWidth: paint.borderBlockStartWidth,
        borderStyle: paint.borderBlockStartStyle,
        borderColor: paint.borderBlockStartColor,
        radius: paint.borderStartStartRadius,
        backgroundColor: paint.backgroundColor,
        backgroundImage: paint.backgroundImage,
        boxShadow: paint.boxShadow,
        opacity: paint.opacity,
      };
    };
    const mark = (element: Element) => {
      const paint = getComputedStyle(element);
      const { width, height } = element.getBoundingClientRect();
      return { width, height, color: paint.color, strokeWidth: paint.strokeWidth };
    };

    expect(box(checked)).toEqual(box(required(checkedBox, 'checked Checkbox')));
    expect(box(pending)).toEqual(box(required(pendingBox, 'unchecked Checkbox')));
    expect(mark(check)).toEqual(mark(checkedMark));
    const glyph = check.getBoundingClientRect();
    const frame = checked.getBoundingClientRect();
    expect(glyph.left - frame.left).toBeCloseTo(frame.right - glyph.right, 1);
    expect(glyph.top - frame.top).toBeCloseTo(frame.bottom - glyph.bottom, 1);
  } finally {
    await browser.emulateReducedMotion(null);
  }
});

it('S14 paints task boxes from the forced palette without the rest gradient', async (context) => {
  try {
    await browser.emulateForcedColors('active');
    await browser.emulateReducedMotion('reduce');
    const { host } = mount('- [x] Label each field\n- [ ] Explain each error');
    await expect
      .element(page.getByRole('checkbox', { name: 'Explain each error', checked: false }))
      .toBeDisabled();
    await requireForcedColorsQuery(context);
    const pending = required(
      host.shadowRoot?.querySelector<HTMLInputElement>('input:not(:checked)'),
      'pending task',
    );
    const checked = required(
      host.shadowRoot?.querySelector<HTMLInputElement>('input:checked'),
      'completed task',
    );
    const palette = document.createElement('span');
    palette.style.cssText = 'color: CanvasText; background-color: Canvas; border-color: Highlight';
    fixture.append(palette);
    const forced = getComputedStyle(palette);
    for (const box of [pending, checked]) {
      const paint = getComputedStyle(box);
      expect(paint.backgroundImage).toBe('none');
      expect(paint.boxShadow).toBe('none');
    }
    expect(getComputedStyle(pending).borderBlockStartColor).toBe(forced.color);
    expect(getComputedStyle(pending).backgroundColor).toBe(forced.backgroundColor);
    expect(getComputedStyle(checked).backgroundColor).toBe(forced.borderBlockStartColor);
  } finally {
    await browser.emulateForcedColors(null);
    await browser.emulateReducedMotion(null);
  }
});

it('S15 presents known alert tones and strips the unknown marker from its quotation', async () => {
  const { host } = mount(markdownBlocksExample);
  await expect
    .element(page.getByText('Place the error near the field.', { exact: true }))
    .toBeVisible();
  await expect
    .poll(() => Array.from(host.shadowRoot?.querySelectorAll('ki-note') ?? [], (note) => note.tone))
    .toEqual(['info', 'success', 'neutral', 'warning', 'danger']);
  expect(host.shadowRoot?.querySelector('blockquote')?.textContent.trim()).toBe(
    'Place the error near the field.',
  );
  expect(host.shadowRoot?.textContent).not.toContain('[!');
});

it('S16 presents all three thematic breaks as Kimen Dividers with separator semantics', async () => {
  const { host } = mount(markdownBlocksExample);
  await expect.element(page.getByText('After the final break.', { exact: true })).toBeVisible();
  await expect
    .poll(() => host.shadowRoot?.querySelectorAll('ki-divider[role="separator"]').length)
    .toBe(3);
  const dividers = Array.from(host.shadowRoot?.querySelectorAll('ki-divider') ?? []);
  await expect
    .poll(() => dividers.every((divider) => divider.shadowRoot?.querySelector('[part="divider"]')))
    .toBe(true);
});

it('S16 keeps a hyphen line directly under prose as a heading underline', async () => {
  const { host } = mount('Title\n---\nBody.\n\n---\n\nAfter.');
  await expect.element(page.getByRole('heading', { level: 4, name: 'Title' })).toBeVisible();
  await expect.element(page.getByText('After.', { exact: true })).toBeVisible();
  const dividers = host.shadowRoot?.querySelectorAll('ki-divider[role="separator"]') ?? [];
  expect(dividers).toHaveLength(1);
  expect(dividers[0]?.previousElementSibling?.textContent).toBe('Body.');
  expect(host.shadowRoot?.textContent).not.toContain('---');
});

// Decimal digits for text that must start exactly at the indent. Firefox
// stores a rect's x and width in single precision, so in rtl the right edge of
// a text run (x + width) reads up to 2^-16 px off where it is laid out. Three
// digits stay far finer than any engine's layout unit (1/60 px in Gecko,
// 1/64 px in Blink and WebKit): a real one-unit offset still fails.
const edgeDigits = 3;

it.each(['ltr', 'rtl'])(
  'S17 aligns the list text and markers at the same indent in %s',
  async (dir) => {
    try {
      await browser.emulateReducedMotion('reduce');
      fixture.dir = dir;
      const { host } = mount(markdownBlocksExample);
      await expect.element(page.getByText('Review the result', { exact: true })).toBeVisible();
      const lists = Array.from(host.shadowRoot?.querySelectorAll('ol, ul') ?? []);
      expect(lists.map((list) => list.querySelectorAll('li').length)).toEqual([2, 2, 1]);
      const content = required(host.shadowRoot?.querySelector('[part="content"]'), 'content');
      const fromStart = (rect: DOMRect) => {
        const view = content.getBoundingClientRect();
        return dir === 'ltr' ? rect.left - view.left : view.right - rect.right;
      };
      // Every item of the three lists: where its text starts and where the
      // centre of its bullet, number or checkbox sits.
      const textStart = (item: Element) => {
        const walker = document.createTreeWalker(item, NodeFilter.SHOW_TEXT, (node) =>
          node.textContent?.trim() && !node.parentElement?.closest('.list-marker')
            ? NodeFilter.FILTER_ACCEPT
            : NodeFilter.FILTER_SKIP,
        );
        const text = walker.nextNode();
        if (!text) throw new Error('Missing item text');
        const range = document.createRange();
        range.selectNodeContents(text);
        return fromStart(range.getBoundingClientRect());
      };
      const markerCentre = (item: Element) => {
        const marker = item.querySelector(':scope > .list-marker');
        if (!marker) return Number.NaN;
        const range = document.createRange();
        range.selectNodeContents(marker);
        const box =
          marker.querySelector('input')?.getBoundingClientRect() ?? range.getBoundingClientRect();
        return fromStart(box) + box.width / 2;
      };
      const measure = () =>
        lists.map((list) =>
          Array.from(list.querySelectorAll(':scope > li'), (item) => ({
            text: textStart(item),
            marker: markerCentre(item),
          })),
        );

      const defaults = measure().flat();
      const probe = document.createElement('div');
      probe.style.inlineSize = 'var(--ki-markdown-list-indent)';
      fixture.append(probe);
      const indent = probe.getBoundingClientRect().width;
      expect(indent).toBeGreaterThan(0);
      for (const item of defaults) {
        expect(item.text).toBeCloseTo(indent, edgeDigits);
        expect(item.marker).toBeCloseTo(defaults[0]?.marker ?? Number.NaN, 1);
      }

      host.style.setProperty('--ki-markdown-list-indent', '40px');
      const starts = measure().map((items) => items.map((item) => item.text));
      expect(starts.map((items) => items.length)).toEqual([2, 2, 1]);
      for (const start of starts.flat()) {
        expect(start).toBeCloseTo(40, edgeDigits);
      }
      const centers = measure().flat();
      for (const item of centers) {
        expect(item.marker).toBeCloseTo(centers[0]?.marker ?? Number.NaN, 1);
      }
      expect(centers[0]?.marker).toBeLessThan(40);
      const ordered = required(host.shadowRoot?.querySelector('ol'), 'ordered list');
      expect(ordered.start).toBe(3);
      expect(
        Array.from(ordered.querySelectorAll('.list-marker'), (marker) => marker.textContent),
      ).toEqual(['3.', '4.']);
    } finally {
      await browser.emulateReducedMotion(null);
    }
  },
);

it('uses onmars reading typography in the rendered paragraph', async () => {
  const { host } = mount('Every field needs a label.');
  await expect.element(page.getByText('Every field needs a label.')).toBeVisible();
  const paragraph = host.shadowRoot?.querySelector('p');
  if (!paragraph) throw new Error('Missing Markdown paragraph');
  expectTextWeight(paragraph, 'body');
  expect(getComputedStyle(paragraph).fontSize).toBe('15px');
});
