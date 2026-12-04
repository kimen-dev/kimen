import { createElement, type ReactNode, useEffect } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { assert, expect, it, onTestFinished, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

declare global {
  interface ImportMeta {
    glob<T>(
      pattern: string,
      options: { query: '?raw'; import: 'default'; eager: true },
    ): Record<string, T>;
  }
}

const [guide] = Object.values(
  import.meta.glob<string>('../../../site/docs/src/content/docs/guides/react.mdx', {
    query: '?raw',
    import: 'default',
    eager: true,
  }),
);

function nativeRecipe() {
  const block = [...(guide ?? '').matchAll(/^```html\n([\s\S]*?)^```/gmu)]
    .map(([, html]) => html)
    .find((html) => html?.includes('id="catalog-query"'));
  if (!block) throw new Error('Missing native-controls recipe in the React guide');
  return block;
}

// Build the matching uncontrolled React tree from the server markup, before
// the user edits it. The fixture keeps the published HTML as its only source.
function reactMarkup(node: ChildNode, key: number): ReactNode {
  if (node instanceof Text) return node.data;
  if (!(node instanceof HTMLElement)) throw new Error('Expected native markup in the guide');
  const props: Record<string, unknown> = { key };
  for (const { name, value } of node.attributes) {
    if (name !== 'selected') props[name === 'for' ? 'htmlFor' : name] = value;
  }
  if (node instanceof HTMLSelectElement) props['defaultValue'] = node.value;
  return createElement(node.localName, props, ...Array.from(node.childNodes, reactMarkup));
}

function HydrationProbe({ children, ready }: { children: ReactNode; ready: () => void }) {
  useEffect(ready, [ready]);
  return children;
}

it('the React guide native form preserves input, selection and focus through delayed hydration', async () => {
  const surface = document.createElement('main');
  surface.innerHTML = nativeRecipe();
  document.body.append(surface);
  const markup = Array.from(surface.childNodes, reactMarkup);
  const form = surface.querySelector('form');
  const input = form?.querySelector('input');
  const select = form?.querySelector('select');
  assert.exists(form);
  assert.exists(input);
  assert.exists(select);

  onTestFinished(() => {
    surface.remove();
  });
  const errors = vi.fn();
  const ready = vi.fn();
  const submissions: FormData[] = [];
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    submissions.push(new FormData(form, event.submitter));
  });
  const search = page.getByRole('searchbox', { name: 'Search the catalog' });
  await search.fill('space opera');
  await page.getByRole('combobox', { name: 'Format' }).selectOptions('');
  await search.click();
  input.setSelectionRange(4, 4);
  expect(document.activeElement).toBe(input);

  const root = hydrateRoot(surface, <HydrationProbe ready={ready}>{markup}</HydrationProbe>, {
    onRecoverableError: errors,
  });
  onTestFinished(() => {
    root.unmount();
  });
  await expect.poll(() => ready.mock.calls.length).toBe(1);
  expect(errors).not.toHaveBeenCalled();
  expect(surface.querySelector('form')).toBe(form);
  expect(form.querySelector('input')).toBe(input);
  expect(form.querySelector('select')).toBe(select);
  expect(document.activeElement).toBe(input);
  expect(input.value).toBe('space opera');
  expect(input.selectionStart).toBe(4);
  expect(input.selectionEnd).toBe(4);
  expect(select.value).toBe('');

  await userEvent.keyboard('{Enter}');
  expect(submissions.map((data) => Array.from(data))).toEqual([
    [
      ['q', 'space opera'],
      ['format', ''],
    ],
  ]);
});
