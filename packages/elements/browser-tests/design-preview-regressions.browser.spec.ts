import tokens from '@kimen/tokens/css?raw';
import material3 from '@kimen/tokens/css/material3?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { defineAllComponents } from './all-components';

const sheet = document.createElement('style');
const fixture = document.createElement('main');

beforeAll(() => {
  defineAllComponents();
  sheet.textContent = tokens + material3;
  document.head.append(sheet);
  document.body.append(fixture);
});
afterEach(() => {
  fixture.replaceChildren();
  fixture.removeAttribute('data-ki-theme');
  fixture.removeAttribute('data-ki-color-scheme');
});
afterAll(() => {
  sheet.remove();
  fixture.remove();
});

async function painted(selector: string, part: string) {
  const match = () => fixture.querySelector(selector)?.shadowRoot?.querySelector(part);
  await expect.poll(match).toBeTruthy();
  const element = match();
  if (!element) throw new Error(`Missing ${selector} ${part}`);
  return getComputedStyle(element);
}

it('keeps idle sidebar controls transparent over the rail', async () => {
  fixture.innerHTML = `<ki-sidebar collapsible>
    <ki-sidebar-group label="Workspace"><ki-sidebar-item href="#reports">Reports</ki-sidebar-item></ki-sidebar-group>
  </ki-sidebar>`;
  for (const [component, part] of [
    ['ki-sidebar', '[part="toggle"]'],
    ['ki-sidebar-group', '[part="heading"]'],
    ['ki-sidebar-item', 'a'],
  ] as const) {
    expect((await painted(component, part)).backgroundColor).toBe('rgba(0, 0, 0, 0)');
  }
});

it('gives TopNav one square block-end divider and a clear subtitle in dark', async () => {
  fixture.setAttribute('data-ki-color-scheme', 'dark');
  fixture.innerHTML = `<ki-top-nav variant="app-bar" screen-title="Release" subtitle="Version 2.4"></ki-top-nav>
    <ki-app-shell><ki-top-nav slot="header" label="Workspace"></ki-top-nav></ki-app-shell>`;
  const bar = await painted('main > ki-top-nav', '.bar');
  expect(bar.borderStartStartRadius).toBe('0px');
  expect(bar.borderInlineStartWidth).toBe('0px');
  expect(bar.borderBlockEndWidth).toBe('1px');
  expect((await painted('main > ki-top-nav', '[part="subtitle"]')).backgroundColor).toBe(
    'rgba(0, 0, 0, 0)',
  );
  expect((await painted('ki-app-shell > ki-top-nav', '.bar')).borderBlockEndWidth).toBe('0px');
});

it('keeps menu shortcuts as caption text in both themes', async () => {
  fixture.innerHTML = '<ki-menu-item shortcut="F2">Rename</ki-menu-item>';
  for (const theme of ['onmars', 'material3']) {
    fixture.setAttribute('data-ki-theme', theme);
    const shortcut = await painted('ki-menu-item', '[part="shortcut"]');
    expect(shortcut.borderBlockEndWidth).toBe('0px');
    expect(shortcut.minBlockSize).toBe('auto');
  }
});

it('preserves the caption size and the Material 3 destination geometry', async () => {
  fixture.innerHTML =
    '<ki-mobile-nav><ki-mobile-nav-item href="#home" icon-name="house">Home</ki-mobile-nav-item></ki-mobile-nav>';
  const link = await painted('ki-mobile-nav-item', '[part="link"]');
  const caption = document.createElement('span');
  caption.style.fontSize = 'var(--ki-typography-size-caption-1)';
  fixture.append(caption);
  expect(link.fontSize).toBe(getComputedStyle(caption).fontSize);
  fixture.setAttribute('data-ki-theme', 'material3');
  expect(link.borderStartStartRadius).toBe('0px');
});

it('keeps the combobox surface independent of Card corners', async () => {
  fixture.style.setProperty('--ki-card-radius', '0px');
  fixture.innerHTML =
    '<ki-combobox label="Person"><ki-option value="ana">Ana</ki-option></ki-combobox>';
  const list = await painted('ki-combobox', '[part="listbox"]');
  expect(list.borderStartStartRadius).toBe('10px');
  fixture.style.setProperty('--ki-corner-field-surface', '19px');
  expect(list.borderStartStartRadius).toBe('19px');
  fixture.style.removeProperty('--ki-corner-field-surface');
  fixture.style.removeProperty('--ki-card-radius');
});

it('marks the onmars drop target with a dashed outline', async () => {
  fixture.innerHTML = '<ki-file-upload label="Files"></ki-file-upload>';
  expect((await painted('ki-file-upload', '[part="drop-zone"]')).borderBlockStartStyle).toBe(
    'dashed',
  );
});

it('keeps inline and block code regular inside Markdown', async () => {
  fixture.innerHTML = '<ki-markdown></ki-markdown>';
  const markdown = fixture.querySelector('ki-markdown');
  if (!markdown) throw new Error('Missing Markdown');
  markdown.srcText = 'Try `--help`.\n\n```text\nStatus: ready\n```';
  expect((await painted('ki-markdown', 'code')).fontWeight).toBe('400');
  const block = markdown.shadowRoot?.querySelector('ki-code-block');
  await expect.poll(() => block?.shadowRoot?.querySelector('code')).toBeTruthy();
  const code = block?.shadowRoot?.querySelector('code');
  if (!code) throw new Error('Missing highlighted code block');
  expect(getComputedStyle(code).fontWeight).toBe('400');
});

it('keeps the file upload label clear over the page surface', async () => {
  fixture.innerHTML = '<ki-file-upload label="Files"></ki-file-upload>';
  const label = await painted('ki-file-upload', '[part="label"]');
  expect(label.backgroundColor).toBe('rgba(0, 0, 0, 0)');
  const upload = fixture.querySelector('ki-file-upload');
  if (!upload) throw new Error('Missing file upload');
  fixture.style.setProperty('--ki-file-upload-row-bg', '#123456');
  try {
    expect(label.backgroundColor).toBe('rgb(18, 52, 86)');
  } finally {
    fixture.style.removeProperty('--ki-file-upload-row-bg');
  }
});

it('paints compact pagination arrows like secondary controls at rest', async () => {
  fixture.innerHTML = '<ki-pagination variant="compact" page="5" pages="12"></ki-pagination>';
  const button = () =>
    fixture
      .querySelector('ki-pagination')
      ?.shadowRoot?.querySelector('.compact [part="previous"]')
      ?.shadowRoot?.querySelector('button');
  await expect.poll(button).toBeTruthy();
  const backing = button();
  if (!backing) throw new Error('Missing compact arrow');
  const paint = getComputedStyle(backing);
  expect(paint.backgroundColor).toBe('rgb(255, 255, 255)');
  expect(paint.borderBlockStartWidth).toBe('1px');
});

it('keeps the Reasoning trigger quiet at rest', async () => {
  fixture.innerHTML = '<ki-reasoning open><p>Check inputs.</p></ki-reasoning>';
  const summary = await painted('ki-reasoning', 'summary');
  expect(summary.backgroundColor).toBe('rgba(0, 0, 0, 0)');
  expect(summary.borderBlockStartWidth).toBe('0px');
});

it('keeps the Confirmation tool name at the code weight', async () => {
  fixture.innerHTML = '<ki-confirmation heading="Confirm" action="send_email"></ki-confirmation>';
  expect((await painted('ki-confirmation', 'code')).fontWeight).toBe('400');
});
