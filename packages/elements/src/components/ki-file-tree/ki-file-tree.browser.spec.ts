// @spec:203-ki-file-tree
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../browser-tests/axe';
import { defineCustomElement } from '../../../dist/components/ki-file-tree.js';

const styles = document.createElement('style');
const fixture = document.createElement('main');

beforeAll(() => {
  defineCustomElement();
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

function mount(props: Partial<HTMLKiFileTreeElement> = {}): HTMLKiFileTreeElement {
  const element = document.createElement('ki-file-tree');
  Object.assign(element, props);
  fixture.append(element);
  return element;
}

it('S4 restyles the frame through an authored token', async () => {
  const element = mount({ files: [{ path: 'main.ts' }] });
  const browser = commands as unknown as {
    emulateReducedMotion(value: 'reduce' | null): Promise<void>;
  };
  await browser.emulateReducedMotion('reduce');
  try {
    element.style.setProperty('--ki-file-tree-bg', 'rgb(226, 238, 242)');
    await expect
      .poll(() => {
        const frame = element.shadowRoot?.querySelector('[part="frame"]');
        return frame && getComputedStyle(frame).backgroundColor;
      })
      .toBe('rgb(226, 238, 242)');
  } finally {
    await browser.emulateReducedMotion(null);
  }
});

const files = [
  { path: 'src/seed.ts', content: 'const seed = 1;' },
  { path: 'src/main.ts', status: 'modified', content: 'const main = 2;\nexport { main };' },
] as const;

it('S1 reports the chosen file path once', async () => {
  const tree = mount({ files, selected: 'src/seed.ts' });
  const select = vi.fn<(event: Event) => void>();
  tree.addEventListener('ki-select', select);
  await page.getByRole('treeitem', { name: /^main\.ts M\s*, Modified$/u }).click();
  await expect
    .poll(() => (select.mock.calls[0]?.[0] as CustomEvent<unknown> | undefined)?.detail)
    .toEqual({ path: 'src/main.ts' });
  expect(select).toHaveBeenCalledTimes(1);
});

it('S2 opens a folder with the inherited keyboard model', async () => {
  mount({ files });
  const folder = page.getByRole('treeitem', { name: 'src', exact: true });
  await expect.element(folder).toHaveAttribute('aria-expanded', 'false');
  (folder.element() as HTMLElement).focus();
  await userEvent.keyboard('{ArrowRight}');
  await expect.element(folder).toHaveAttribute('aria-expanded', 'true');
  await userEvent.keyboard('{ArrowRight}');
  const file = page.getByRole('treeitem', { name: 'seed.ts', exact: true });
  await expect.poll(() => file.query()?.matches(':focus')).toBe(true);
});

it('S3 exposes the changed file name and status and passes axe', async () => {
  mount({ files, selected: 'src/main.ts' });
  await expect.element(page.getByRole('tree', { name: 'Project files' })).toBeVisible();
  await expect
    .element(page.getByRole('treeitem', { name: /^main\.ts M\s*, Modified$/u }))
    .toHaveAttribute('aria-selected', 'true');
  await expectAccessible(fixture);
});

it('S5 updates the numbered preview after a selection', async () => {
  const tree = mount({ files, selected: 'src/seed.ts', preview: true });
  const preview = () => tree.shadowRoot?.querySelector('ki-code-block')?.shadowRoot;
  const source = () =>
    Array.from(preview()?.querySelectorAll('.line-text') ?? [], (line) => line.textContent);
  await expect.poll(source).toEqual(['const seed = 1;']);

  await page.getByRole('treeitem', { name: /^main\.ts M\s*, Modified$/u }).click();
  await expect.element(page.getByRole('region', { name: /src\/main.ts/u })).toBeVisible();
  await expect.poll(source).toEqual(['const main = 2;', 'export { main };']);
  expect(
    Array.from(preview()?.querySelectorAll('.line-number') ?? [], (line) => line.textContent),
  ).toEqual(['1', '2']);
});

it('S6 treats file names and source markup as text', async () => {
  const tree = mount({
    files: [{ path: '<img>.html', content: '<svg>' }],
    selected: '<img>.html',
    preview: true,
  });
  const item = page.getByRole('treeitem', { name: '<img>.html' });
  await expect.element(item).toBeVisible();
  const row = tree.shadowRoot?.querySelector('ki-tree-item[data-file]');
  expect(row?.querySelector('bdi')?.textContent).toBe('<img>.html');
  expect(row?.querySelector('img')).toBeNull();
  const preview = () => tree.shadowRoot?.querySelector('ki-code-block')?.shadowRoot;
  await expect.poll(() => preview()?.querySelector('.line-text')?.textContent).toBe('<svg>');
  expect(preview()?.querySelector('svg')).toBeNull();
});
