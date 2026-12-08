// @spec:301-catalog-host-options
import { Buffer } from 'node:buffer';
import { catalogData } from '@kimen/catalog';
import { expect, it } from 'vitest';
import {
  restrictCatalog,
  uiSpecCompactJsonSchema,
  uiSpecComponentJsonSchema,
  uiSpecJsonSchema,
} from '../src/compact.js';
import type { Derivation } from '../src/index.js';
import { withFixtureElementsVersion } from './elements-version-fixture.js';

const components = [
  'caption',
  'ki-alert',
  'ki-badge',
  'ki-button',
  'ki-card',
  'ki-chart',
  'ki-checkbox',
  'ki-input',
  'ki-note',
  'ki-number-input',
  'ki-option',
  'ki-progress',
  'ki-select',
  'ki-spinner',
  'ki-switch',
  'ki-textarea',
  'table',
  'tbody',
  'td',
  'th',
  'thead',
  'tr',
] as const;

function artifact(result: Derivation<Record<string, unknown>>): Record<string, unknown> {
  if (!result.ok) throw new Error(JSON.stringify(result.issues));
  return result.artifact;
}

function chartBranch(document: Record<string, unknown>): unknown {
  return (document['$defs'] as Record<string, unknown>)['ki-chart'];
}

it('S3 S4 measures compact UTF-8 bytes against one filtered 22-component catalog', () => {
  const catalog = restrictCatalog(
    catalogData,
    Object.fromEntries(
      components.map((tag) => {
        const entry = catalogData.components[tag];
        const props = Object.fromEntries(
          Object.entries(entry.props).filter(([name]) => name !== 'href' && name !== 'href-field'),
        );
        return [tag, { ...entry, props }];
      }),
    ),
  );
  const full = artifact(uiSpecJsonSchema(catalog));
  const open = artifact(uiSpecCompactJsonSchema(catalog));
  const closed = artifact(uiSpecCompactJsonSchema(catalog, { closedTree: true }));
  const detail = artifact(uiSpecComponentJsonSchema(catalog, 'ki-chart'));
  const series = {
    full: withFixtureElementsVersion(JSON.stringify(full), ')'),
    fullChartBranch: JSON.stringify(chartBranch(full)),
    openAnnouncement: withFixtureElementsVersion(JSON.stringify(open), ')'),
    closedAnnouncement: withFixtureElementsVersion(JSON.stringify(closed), ')'),
    chartContract: withFixtureElementsVersion(JSON.stringify(detail), ')'),
    contractChartBranch: JSON.stringify(chartBranch(detail)),
  };
  const sizes = Object.fromEntries(
    Object.entries(series).map(([name, json]) => {
      const bytes = Buffer.byteLength(json);
      return [name, { bytes, approximateTokens: Math.round(bytes / 4) }];
    }),
  );
  process.stdout.write(`${JSON.stringify(sizes, null, 2)}\n`);
  expect(sizes).toMatchInlineSnapshot(`
    {
      "chartContract": {
        "approximateTokens": 6531,
        "bytes": 26124,
      },
      "closedAnnouncement": {
        "approximateTokens": 992,
        "bytes": 3966,
      },
      "contractChartBranch": {
        "approximateTokens": 5290,
        "bytes": 21159,
      },
      "full": {
        "approximateTokens": 31032,
        "bytes": 124126,
      },
      "fullChartBranch": {
        "approximateTokens": 17657,
        "bytes": 70626,
      },
      "openAnnouncement": {
        "approximateTokens": 1272,
        "bytes": 5086,
      },
    }
  `);
});
