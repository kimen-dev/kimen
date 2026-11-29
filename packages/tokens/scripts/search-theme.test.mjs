import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Verify values in the published sheets.
import { buildPublicStylesheetSurface } from '../../../scripts/lib/css-token-surface.mjs';

const references = {
  'bar-height': 'input-height',
  'bar-radius': 'input-radius',
  'bar-bg': 'input-rest-bg',
  'bar-hover-bg': 'input-hover-bg',
  'bar-hover-border': 'input-hover-border',
  'bar-focus-bg': 'input-focus-bg',
  'bar-focus-ring-offset': 'input-focus-ring-offset',
  'bar-padding-inline-start': 'input-padding-inline',
  'bar-padding-inline-end': 'input-padding-inline',
  'input-padding-inline': 'input-gap',
  'input-size': 'input-font-size',
  'input-weight': 'input-font-weight',
  'input-line-height': 'input-line-height',
  'control-size': 'icon-button-sm-size',
  'control-radius': 'button-sm-radius',
  'view-control-size': 'icon-button-lg-size',
  'view-control-radius': 'button-lg-radius',
  'view-control-icon-size': 'icon-button-lg-icon-size',
  'view-radius': 'menu-radius',
  'view-bg': 'menu-bg',
  'view-shadow': 'menu-shadow',
  'option-active-bg': 'menu-item-hover-bg',
  'option-height': 'menu-item-height',
  'option-touch-height': 'menu-touch-target',
  'modal-row-height': 'menu-touch-target',
  'option-padding-block': 'menu-item-padding',
  'option-padding-inline': 'menu-inline-padding',
  'option-radius': 'menu-item-radius',
  'option-size': 'menu-font-size',
  'option-line-height': 'menu-line-height',
};
const name = (token) => `--ki-${token}`;
const sheet = (file) => readFile(new URL(`../dist/css/${file}`, import.meta.url), 'utf8');
const onmars = await sheet('tokens.css');
const material3 = await sheet('tokens.material3.css');
const themes = buildPublicStylesheetSurface({
  packageExports: {
    './css': { target: './dist/css/tokens.css' },
    './css/material3': { target: './dist/css/tokens.material3.css' },
  },
  publicTokenNames: [
    ...Object.keys(references).map((token) => name(`search-${token}`)),
    ...new Set(Object.values(references).map(name)),
    name('search-bar-focus-ring-inset'),
    name('space-zero'),
    name('focus-ring-width'),
  ],
  stylesheetSources: { './css': onmars, './css/material3': material3 },
});

test('onmars search uses the input and menu values in every scheme and mode', () => {
  for (const [context, values] of Object.entries(themes['./css'].contexts)) {
    for (const [token, reference] of Object.entries(references)) {
      assert.equal(
        values[name(`search-${token}`)],
        values[name(reference)],
        `${context}: ${token}`,
      );
    }
  }
});

test('Material 3 keeps the pre-amendment search geometry in each scheme', () => {
  for (const scheme of ['light', 'dark']) {
    const values = themes['./css/material3'].contexts[scheme];
    assert.equal(values[name('search-bar-height')], '3.5rem');
    assert.equal(values[name('search-bar-radius')], '9999px');
    assert.equal(values[name('search-control-size')], '2.75rem');
    assert.equal(values[name('search-view-radius')], '16px');
    // The focus ring stays inside the bar edge, as before the amendment.
    assert.equal(values[name('search-bar-focus-ring-offset')], values[name('space-zero')]);
    assert.equal(values[name('search-bar-focus-ring-inset')], values[name('focus-ring-width')]);
  }
});
