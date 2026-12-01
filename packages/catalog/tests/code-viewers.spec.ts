// @spec:202-ki-json-viewer
// @spec:203-ki-file-tree
// @spec:206-ki-artifact
import { describe, expect, it, vi } from 'vitest';
import { renderUiSpec } from '../src/index.js';

const markup = '<img src=x>';
const cases = [
  { component: 'ki-json-viewer', prop: 'json', value: JSON.stringify({ markup }), invalid: {} },
  {
    component: 'ki-file-tree',
    prop: 'files-json',
    value: JSON.stringify([{ path: markup }]),
    invalid: [],
  },
  { component: 'ki-diff', prop: 'new', value: markup, invalid: true },
  { component: 'ki-terminal', prop: 'command', value: markup, invalid: 0 },
  { component: 'ki-artifact', prop: 'heading', value: markup, invalid: null },
] as const;

describe('guarded code and data viewers', () => {
  it.each(cases)('renders literal data into $component', ({ component, prop, value }) => {
    const surface = document.createElement('main');
    const result = renderUiSpec(
      { version: 1, root: { component, props: { [prop]: value } } },
      { surface },
    );
    expect(result.ok, JSON.stringify(result.diagnostics)).toBe(true);
    expect(surface.querySelector(component)?.getAttribute(prop)).toBe(value);
    expect(surface.querySelector('img')).toBeNull();
  });

  it.each(cases)('rejects invalid data for $component', ({ component, prop, invalid }) => {
    const surface = document.createElement('main');
    const result = renderUiSpec(
      { version: 1, root: { component, props: { [prop]: invalid } } },
      { surface },
    );
    expect(result.ok).toBe(false);
    expect(surface.childElementCount).toBe(0);
  });

  it('rejects executable URL schemes and undeclared handler props', () => {
    const surface = document.createElement('main');
    for (const props of [
      { heading: 'Artifact', src: 'javascript:void(0)' },
      { heading: 'Artifact', onclick: 'alert(1)' },
    ]) {
      const result = renderUiSpec(
        { version: 1, root: { component: 'ki-artifact', props } },
        { surface },
      );
      expect(result.ok).toBe(false);
      expect(surface.childElementCount).toBe(0);
    }
  });

  it('S8 rejects malformed viewer JSON', () => {
    const { ok } = renderUiSpec(
      { version: 1, root: { component: 'ki-json-viewer', props: { json: '[' } } },
      { surface: document.createElement('main') },
    );
    expect(ok).toBe(false);
  });

  it('S7 rejects a file with an unknown status', () => {
    const { ok } = renderUiSpec(
      {
        version: 1,
        root: {
          component: 'ki-file-tree',
          props: { 'files-json': '[{"path":"file","status":"unknown"}]' },
        },
      },
      { surface: document.createElement('main') },
    );
    expect(ok).toBe(false);
  });

  it('S10 rejects an HTTP artifact preview', () => {
    const { ok } = renderUiSpec(
      {
        version: 1,
        root: {
          component: 'ki-artifact',
          props: { heading: 'Artifact', src: 'http://example.invalid/' },
        },
      },
      { surface: document.createElement('main') },
    );
    expect(ok).toBe(false);
  });

  it.each([
    ['ki-artifact', 'src', 'http://example.invalid/preview'],
    ['ki-artifact', 'src', '/preview'],
    ['ki-artifact', 'src', 'https://user@example.invalid/preview'],
    ['ki-json-viewer', 'json', '{"unfinished"'],
    ['ki-file-tree', 'files-json', '['],
    ['ki-file-tree', 'files-json', '{}'],
    ['ki-file-tree', 'files-json', '[{"path":"valid"},{"path":"bad","status":"unknown"}]'],
    ['ki-file-tree', 'files-json', '[{"path":"src/../file"}]'],
    ['ki-file-tree', 'files-json', '[{"path":"file","size":-1}]'],
    ['ki-file-tree', 'files-json', '[{"path":"file","content":2}]'],
  ])('rejects %s %s value %s before mounting', (component, prop, value) => {
    const surface = document.createElement('main');
    const result = renderUiSpec(
      {
        version: 1,
        root: {
          component,
          props: { ...(component === 'ki-artifact' ? { heading: 'Artifact' } : {}), [prop]: value },
        },
      },
      { surface },
    );
    expect(result.diagnostics).toEqual(
      expect.arrayContaining([expect.objectContaining({ path: `root.props.${prop}` })]),
    );
    expect(result.ok).toBe(false);
    expect(surface.childElementCount).toBe(0);
  });

  it('enforces the origin policy for valid HTTPS artifact previews', () => {
    const preview = (origin: string) =>
      renderUiSpec(
        {
          version: 1,
          root: {
            component: 'ki-artifact',
            props: { heading: 'A', src: 'https://example.invalid/p' },
          },
        },
        { surface: document.createElement('main'), allowedUrlOrigins: [origin] },
      );

    expect(preview('https://example.invalid').ok).toBe(true);
    expect(preview('https://other.invalid').diagnostics).toEqual(
      expect.arrayContaining([expect.objectContaining({ rule: 'url-origin' })]),
    );
  });

  it('binds a declared file selection action to the selected path', () => {
    const surface = document.createElement('main');
    const onAction = vi.fn();
    const files = '[{"path":"src/main.ts"}]';
    const result = renderUiSpec(
      {
        version: 1,
        actions: ['inspect'],
        root: { component: 'ki-file-tree', action: 'inspect', props: { 'files-json': files } },
      },
      { surface, onAction },
    );
    expect(result.ok).toBe(true);
    const tree = surface.querySelector('ki-file-tree');
    if (!tree) throw new Error('Missing file tree');
    Object.assign(tree, { selected: 'src/main.ts' });
    tree.dispatchEvent(new CustomEvent('ki-select', { bubbles: true }));
    expect(onAction).toHaveBeenCalledExactlyOnceWith({
      action: 'inspect',
      data: { 'files-json': files, selected: 'src/main.ts' },
      path: 'root',
    });
  });
});
