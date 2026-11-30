import { expect, it, vi } from 'vitest';
import {
  A2UI_BASIC_CATALOG_IDS,
  A2UI_V1_BASIC_CATALOG_IDS,
  type A2uiActionMessage,
  createA2uiAdapter,
} from '../src/index.js';

const columns = [{ key: 'service', label: 'Service', sortable: true }];
const rows = [{ id: 'billing', service: 'Billing API' }];
const root = {
  id: 'root',
  component: 'DataTable',
  caption: 'Deployments',
  columns,
  rows,
  pageSize: 2,
};

it.each(['1.0', 'v0.9.1'] as const)(
  'maps DataTable through the guarded renderer on %s',
  (version) => {
    const surface = document.createElement('main');
    const onAction = vi.fn<(event: A2uiActionMessage) => void>();
    const adapter = createA2uiAdapter({ surface, onAction });
    expect(
      adapter.apply(
        version === '1.0'
          ? {
              version,
              createSurface: {
                surfaceId: 'services',
                catalogId: A2UI_V1_BASIC_CATALOG_IDS[0] ?? '',
              },
            }
          : {
              version,
              createSurface: { surfaceId: 'services', catalogId: A2UI_BASIC_CATALOG_IDS[0] ?? '' },
            },
      ).ok,
    ).toBe(true);
    expect(
      adapter.apply({ version, updateComponents: { surfaceId: 'services', components: [root] } })
        .ok,
    ).toBe(true);
    const event = { name: 'open', context: { key: 'authored', project: 'deployments' } };
    const bound = adapter.apply({
      version,
      updateComponents: {
        surfaceId: 'services',
        components: [{ ...root, action: { event } }],
      },
    });
    expect(bound.diagnostics).toEqual([]);
    expect(bound.ok).toBe(true);
    const table = surface.querySelector('ki-data-table');
    expect(JSON.parse(table?.getAttribute('columns') ?? 'null')).toEqual(columns);
    expect(JSON.parse(table?.getAttribute('rows') ?? 'null')).toEqual(rows);
    expect(table?.getAttribute('page-size')).toBe('2');
    table?.dispatchEvent(new CustomEvent('ki-row-activate', { detail: { key: 'billing' } }));
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(onAction.mock.calls[0]?.[0]).toMatchObject({
      version,
      action: { name: 'open', context: { key: 'billing', project: 'deployments' } },
    });
    expect(
      adapter.apply({
        version,
        updateComponents: {
          surfaceId: 'services',
          components: [{ ...root, columns: [{ ...columns[0], type: 'unknown' }] }],
        },
      }).ok,
    ).toBe(false);
    expect(surface.querySelector('ki-data-table')).toBe(table);
  },
);
