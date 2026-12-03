// @spec:301-catalog-host-options
import { createHash } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import {
  createLiveSurface,
  createStreamingRenderer,
  getBlock,
  listBlocks,
  preflightUiSpec,
  renderUiSpec,
  validateUiSpec,
} from '../src/index.js';

const card = { component: 'ki-card', slots: { '': ['Card content'] } };
const native = { component: 'p', slots: { '': ['Native paragraph'] } };
const closed = { closedTree: true } as const;

function spec(root: unknown) {
  return { root, version: 1 };
}

function blockExample() {
  const block = getBlock('states');
  if (block === undefined) throw new Error('Missing states block');
  return block.example;
}

describe('closed catalog trees', () => {
  it('S6 rejects root, shorthand and nested blocks before expansion', () => {
    const example = blockExample();
    const lookup = vi.fn();
    const inputs = [
      { input: example, path: 'root.block' },
      { input: { ...example.root, actions: example.actions }, path: 'spec.block' },
      {
        input: spec({ component: 'ki-card', slots: { '': [example.root] } }),
        path: 'root.slots.[0].block',
      },
    ];
    expect(validateUiSpec(example)).toEqual({ issues: [], ok: true });
    for (const { input, path } of inputs) {
      expect(validateUiSpec(input, { ...closed, resolveSource: lookup })).toMatchObject({
        issues: [{ code: 'block-not-allowed', path }],
        ok: false,
      });
      expect(preflightUiSpec(input, closed)).toMatchObject({
        diagnostics: [{ path, rule: 'block-not-allowed' }],
        ok: false,
      });
    }
    expect(lookup).not.toHaveBeenCalled();
  });

  it('S6 rejects a source-backed dashboard before calling the host lookup', () => {
    const example = getBlock('dashboard')?.example;
    if (example === undefined) throw new Error('Missing dashboard example');
    const chart = example.root['chart'];
    if (chart === null || typeof chart !== 'object') throw new Error('Missing dashboard chart');
    const input = {
      ...example,
      root: { ...example.root, chart: { ...chart, data: { source: 'runs.by_day' } } },
    };
    const resolveSource = vi.fn(() => [{ label: 'Mon', value: 4 }]);
    expect(preflightUiSpec(input, { resolveSource }).ok).toBe(true);
    expect(resolveSource).toHaveBeenCalledWith('runs.by_day');
    resolveSource.mockClear();
    expect(preflightUiSpec(input, { ...closed, resolveSource })).toMatchObject({
      diagnostics: [{ path: 'root.block', rule: 'block-not-allowed' }],
      ok: false,
    });
    expect(resolveSource).not.toHaveBeenCalled();
  });

  it('S7 rejects native nodes at any depth and keeps previously rendered content', () => {
    const surface = document.createElement('div');
    expect(renderUiSpec(spec(card), { ...closed, surface }).ok).toBe(true);
    const previous = surface.innerHTML;
    for (const [input, path] of [
      [spec(native), 'root.component'],
      [spec({ component: 'ki-card', slots: { '': [native] } }), 'root.slots.[0].component'],
    ] as const) {
      expect(validateUiSpec(input).ok).toBe(true);
      expect(validateUiSpec(input, closed)).toMatchObject({
        issues: [{ code: 'native-primitive-not-allowed', path }],
        ok: false,
      });
      expect(renderUiSpec(input, { ...closed, surface })).toMatchObject({
        diagnostics: [{ path, rule: 'native-primitive-not-allowed' }],
        ok: false,
      });
      expect(surface.innerHTML).toBe(previous);
    }
    expect(renderUiSpec(spec(native), { surface })).toEqual({ diagnostics: [], ok: true });
    expect(surface.innerHTML).toBe('<p>Native paragraph</p>');
  });

  it('S8 retains the closed policy for streamed subtrees and live batches', () => {
    const surface = document.createElement('div');
    const stream = createStreamingRenderer({ ...closed, surface });
    expect(stream.push(card).ok).toBe(true);
    expect(stream.push(native)).toMatchObject({
      diagnostics: [{ rule: 'native-primitive-not-allowed' }],
      ok: false,
    });
    const liveSurface = document.createElement('div');
    const live = createLiveSurface({ ...closed, surface: liveSurface });
    expect(live.apply({ ops: [{ op: 'insert', node: { ...card, id: 'card' } }] }).ok).toBe(true);
    const previous = liveSurface.innerHTML;
    expect(
      live.apply({ ops: [{ op: 'insert', parent: 'card', node: { ...native, id: 'native' } }] }),
    ).toMatchObject({ diagnostics: [{ rule: 'native-primitive-not-allowed' }], ok: false });
    expect(liveSurface.innerHTML).toBe(previous);
  });

  it('S8 rejects a streamed source-backed dashboard before lookup', () => {
    const dashboard = getBlock('dashboard');
    if (dashboard === undefined) throw new Error('Missing dashboard example');
    const { example, icons } = dashboard;
    const chart = example.root['chart'];
    if (chart === null || typeof chart !== 'object') throw new Error('Missing dashboard chart');
    const root = { ...example.root, chart: { ...chart, data: { source: 'runs.by_day' } } };
    const resolveSource = vi.fn(() => [{ label: 'Mon', value: 4 }]);
    const surface = document.createElement('div');
    const options = { actions: example.actions, resolveSource, surface };
    vi.stubGlobal(
      Symbol.for('kimen.icon-registry.v1'),
      new Map(icons.map((icon) => [icon, '<path />'])),
    );
    try {
      expect(createStreamingRenderer(options).push(root)).toEqual({ ok: true, diagnostics: [] });
      expect(resolveSource).toHaveBeenCalledWith('runs.by_day');
      resolveSource.mockClear();
      const stream = createStreamingRenderer({ ...options, ...closed });
      expect(stream.push(card).ok).toBe(true);
      const previous = surface.innerHTML;
      expect(stream.push(root)).toMatchObject({
        ok: false,
        diagnostics: [{ rule: 'block-not-allowed' }],
      });
      expect(resolveSource).not.toHaveBeenCalled();
      expect(surface.innerHTML).toBe(previous);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('S8 rejects block inserts and replacements without changing the live surface', () => {
    const surface = document.createElement('div');
    const live = createLiveSurface({ ...closed, surface });
    expect(live.apply({ ops: [{ op: 'insert', node: { ...card, id: 'card' } }] }).ok).toBe(true);
    const previous = surface.innerHTML;
    const node = { ...blockExample().root, id: 'card' };
    for (const op of [
      { op: 'insert', parent: 'card', node: { ...node, id: 'states' } },
      { op: 'replace', id: 'card', node },
    ] as const) {
      const outcome = live.apply({ ops: [op] });
      expect(outcome).toMatchObject({
        diagnostics: [{ rule: 'block-not-allowed' }],
        ok: false,
      });
      expect(outcome.diagnostics[0]?.path).toMatch(/\.node\.block$/u);
      expect(surface.innerHTML).toBe(previous);
    }
  });

  it('keeps the existing default block render byte-identical with the option omitted or off', () => {
    const icons = listBlocks().flatMap((block) => block.icons);
    vi.stubGlobal(
      Symbol.for('kimen.icon-registry.v1'),
      new Map(icons.map((icon) => [icon, '<path />'])),
    );
    try {
      const implicit = document.createElement('div');
      const explicit = document.createElement('div');
      const example = blockExample();
      expect(renderUiSpec(example, { surface: implicit })).toEqual({ diagnostics: [], ok: true });
      expect(renderUiSpec(example, { closedTree: false, surface: explicit })).toEqual({
        diagnostics: [],
        ok: true,
      });
      expect(implicit.innerHTML).toBe(explicit.innerHTML);
      expect(createHash('sha256').update(implicit.innerHTML).digest('hex')).toBe(
        '454352d03c1c07dad1371d534e002bec0fab31e0304855c2a81da5f4f866254f',
      );
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
