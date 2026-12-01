// @spec:224-ki-filter-bar
import { describe, expect, it, vi } from 'vitest';
import { type ActionEvent, renderUiSpec } from '../src/index.js';

const shell = {
  component: 'ki-app-shell',
  id: 'shell',
  props: { label: 'Workspace', 'collapse-at': '760px', aside: true, collapsed: false },
  slots: {
    nav: [
      {
        component: 'ki-sidebar',
        id: 'routes',
        props: { label: 'Workspace routes', collapsible: true },
        slots: {
          '': [
            {
              component: 'ki-sidebar-item',
              id: 'runs',
              props: { href: '/runs' },
              slots: { '': ['Runs'] },
            },
          ],
        },
      },
    ],
    '': ['Run history'],
    aside: ['Recent activity'],
  },
} as const;

const filters = JSON.stringify([
  {
    key: 'status',
    label: 'Status',
    options: [{ value: 'failed', label: 'Failed' }],
  },
]);

const bar = {
  component: 'ki-filter-bar',
  id: 'filters',
  props: { label: 'Filter runs', filters, results: 24, value: '{"status":"failed"}' },
  action: 'filter-runs',
} as const;

describe('Application shell and filter bar in the guarded catalog', () => {
  it('renders the shell slots and accepts only its declared collapse event', () => {
    const surface = document.createElement('div');
    const onAction = vi.fn<(event: ActionEvent) => void>();
    const root = { ...shell, action: 'save-sidebar' };
    expect(
      renderUiSpec({ root, version: 1, actions: ['save-sidebar'] }, { surface, onAction }).ok,
    ).toBe(true);
    const frame = surface.querySelector('ki-app-shell');
    expect(frame?.querySelector('ki-sidebar')?.getAttribute('slot')).toBe('nav');
    expect(frame?.querySelector('ki-sidebar-item')?.getAttribute('href')).toBe('/runs');

    frame?.dispatchEvent(new CustomEvent('ki-sidebar-change', { bubbles: true }));
    expect(onAction).not.toHaveBeenCalled();
    frame?.dispatchEvent(new CustomEvent('ki-app-shell-change', { detail: { collapsed: 'true' } }));
    expect(onAction).not.toHaveBeenCalled();
    frame?.dispatchEvent(new CustomEvent('ki-app-shell-change', { detail: { collapsed: true } }));
    expect(onAction).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ data: { collapsed: true }, detail: { collapsed: true } }),
    );
  });

  it('S11 renders declarative filter data and projects the full-state event', () => {
    const surface = document.createElement('div');
    const onAction = vi.fn<(event: ActionEvent) => void>();
    const actions = ['filter-runs'];
    expect(renderUiSpec({ root: bar, version: 1, actions }, { surface, onAction }).ok).toBe(true);
    const element = surface.querySelector('ki-filter-bar');
    expect(element?.getAttribute('filters')).toBe(filters);
    expect(element?.getAttribute('results')).toBe('24');
    expect(element?.getAttribute('value')).toBe('{"status":"failed"}');
    element?.dispatchEvent(new CustomEvent('change'));
    expect(onAction).not.toHaveBeenCalled();
    const value = { status: ['failed'], search: 'logs', timeRange: 'all' };
    element?.dispatchEvent(new CustomEvent('ki-filter-change', { detail: { value } }));
    expect(onAction).toHaveBeenCalledTimes(1);
    const action = onAction.mock.calls[0]?.[0];
    const payload = action?.data['value'];
    expect(payload).toBeTypeOf('string');
    expect(typeof payload === 'string' && JSON.parse(payload)).toEqual(value);
    expect(action?.detail).toEqual({ value: payload });
  });

  it.each([
    { search: '', timeRange: '', status: { value: 'failed' } },
    { search: '', timeRange: '', status: ['failed', 7] },
    { search: '', timeRange: '', status: Array.from({ length: 101 }, () => 'failed') },
    { search: 'x'.repeat(1_025), timeRange: '' },
    {
      search: '',
      timeRange: '',
      ...Object.fromEntries(
        Array.from({ length: 8 }, (_, index) => [`test${String(index)}`, '😀'.repeat(256)]),
      ),
    },
    {
      search: '',
      timeRange: '',
      get status() {
        throw new Error('getter must not be read');
      },
    },
    '{"search":"","timeRange":""}',
  ])('S11 does not dispatch malformed or overlong filter reports', (value) => {
    const surface = document.createElement('div');
    const onAction = vi.fn<(event: ActionEvent) => void>();
    expect(
      renderUiSpec(
        { root: bar, version: 1, actions: ['filter-runs'] },
        {
          surface,
          onAction,
        },
      ).ok,
    ).toBe(true);
    const element = surface.querySelector('ki-filter-bar');
    element?.dispatchEvent(new CustomEvent('ki-filter-change', { detail: { value } }));
    expect(onAction).not.toHaveBeenCalled();
  });

  it.each([
    { ...shell, slots: { popup: ['Unsupported'] } },
    { ...shell, props: { ...shell.props, 'collapse-at': 760 } },
    { ...bar, props: { ...bar.props, filters: [{ key: 'status' }] } },
    { ...bar, props: { ...bar.props, results: -1 } },
    { ...bar, props: { ...bar.props, 'onki-filter-change': 'alert(1)' } },
  ])('rejects invalid slots, property types and undeclared handler props', (root) => {
    const surface = document.createElement('div');
    const actions = ['filter-runs'];
    expect(renderUiSpec({ root, version: 1, actions }, { surface }).ok).toBe(false);
    expect(surface.children).toHaveLength(0);
  });
});
