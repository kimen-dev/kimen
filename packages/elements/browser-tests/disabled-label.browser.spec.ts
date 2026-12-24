// @spec:091-ki-number-input
// @spec:102-ki-slider
// @spec:120-ki-rating
// @spec:219-ki-color-picker
import tokensCss from '@kimen/tokens/css?raw';
import material3Css from '@kimen/tokens/css/material3?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';

import { defineAllComponents } from './all-components';
import { SCHEMES, THEMES, themeDocument } from './modes';

const styles = document.createElement('style');
const fixture = document.createElement('main');

beforeAll(() => {
  defineAllComponents();
  styles.textContent = tokensCss + material3Css;
  document.head.append(styles);
  document.body.append(fixture);
});

afterEach(() => {
  fixture.replaceChildren();
  document.documentElement.removeAttribute('data-ki-theme');
  document.documentElement.removeAttribute('data-ki-color-scheme');
});

afterAll(() => {
  fixture.remove();
  styles.remove();
});

const label = (host: Element | null | undefined) =>
  host?.shadowRoot?.querySelector('[part="label"], .label') ?? null;

const fields = [
  ['S18', 'ki-number-input'],
  ['S17', 'ki-slider'],
  ['S29', 'ki-rating'],
  ['S12', 'ki-color-picker'],
] as const;
const cases = fields.flatMap(([id, tag]) =>
  THEMES.flatMap((theme) => SCHEMES.map((scheme) => [id, tag, theme, scheme] as const)),
);

it.each(cases)('%s %s dims its disabled label like a text field in %s %s', async (...test) => {
  const [, tag, theme, scheme] = test;
  themeDocument(theme, scheme);
  fixture.innerHTML = `<${tag} label="Field"></${tag}><${tag} label="Field" disabled></${tag}>
    <fieldset disabled><${tag} label="Field"></${tag}></fieldset>
    <ki-input label="Field" disabled></ki-input>`;
  const ink = (host: Element | null | undefined) => {
    const element = label(host);
    return element && getComputedStyle(element).color;
  };
  const [enabled, disabled, inFieldset] = fixture.querySelectorAll(tag);
  await expect
    .poll(() => label(inFieldset) && label(fixture.querySelector('ki-input')))
    .toBeTruthy();
  const quiet = ink(fixture.querySelector('ki-input'));

  await expect.poll(() => ink(disabled)).toBe(quiet);
  await expect.poll(() => ink(inFieldset)).toBe(quiet);
  expect(ink(enabled)).not.toBe(quiet);
});
