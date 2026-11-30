import { describe, expect, it, vi } from 'vitest';
import { renderUiSpec } from '../src/index.js';

const shell = {
  component: 'ki-app-shell',
  id: 'shell',
  props: { label: 'Workspace', 'collapse-at': '760px', aside: true },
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
    const onAction = vi.fn();
    const root = { ...shell, action: 'save-sidebar' };
    expect(
      renderUiSpec({ root, version: 1, actions: ['save-sidebar'] }, { surface, onAction }).ok,
    ).toBe(true);
    const frame = surface.querySelector('ki-app-shell');
    expect(frame?.querySelector('ki-sidebar')?.getAttribute('slot')).toBe('nav');
    expect(frame?.querySelector('ki-sidebar-item')?.getAttribute('href')).toBe('/runs');

    frame?.dispatchEvent(new CustomEvent('ki-sidebar-change', { bubbles: true }));
    expect(onAction).not.toHaveBeenCalled();
    frame?.dispatchEvent(new CustomEvent('ki-app-shell-change', { detail: { collapsed: true } }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it('renders declarative filter data and accepts the full-state event', () => {
    const surface = document.createElement('div');
    const onAction = vi.fn();
    const actions = ['filter-runs'];
    expect(renderUiSpec({ root: bar, version: 1, actions }, { surface, onAction }).ok).toBe(true);
    const element = surface.querySelector('ki-filter-bar');
    expect(element?.getAttribute('filters')).toBe(filters);
    expect(element?.getAttribute('results')).toBe('24');
    expect(element?.getAttribute('value')).toBe('{"status":"failed"}');
    element?.dispatchEvent(new CustomEvent('change'));
    expect(onAction).not.toHaveBeenCalled();
    element?.dispatchEvent(
      new CustomEvent('ki-filter-change', {
        detail: { value: { status: 'failed', search: '', timeRange: '' } },
      }),
    );
    expect(onAction).toHaveBeenCalledTimes(1);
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
