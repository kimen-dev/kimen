// @spec:291-html-doc-examples
import { readFileSync } from 'node:fs';
import { createFragment } from '@stencil/core/mock-doc';
import { expect, it } from 'vitest';
import { exampleCodeBlocks } from '../browser-tests/doc-example-markdown';
import { contractIssues, exampleElements } from '../browser-tests/doc-example-markup';

function firstHtmlExample(file: URL) {
  const example = exampleCodeBlocks(readFileSync(file, 'utf8')).find(({ lang }) => lang === 'html');
  if (!example) throw new Error(`Missing HTML example in ${file.pathname}`);
  return createFragment(example.value);
}

it('S2: checks an HTML fence with metadata for an undeclared attribute', () => {
  const markdown = [
    '```html title="Demo"',
    '<ki-button typo="unknown">Save</ki-button>',
    '```',
  ].join('\n');
  const contracts = new Map([['ki-button', { attributes: [], slots: [] }]]);
  const findings = exampleCodeBlocks(markdown)
    .filter(({ lang }) => lang === 'html')
    .flatMap(({ value }) => contractIssues(exampleElements(createFragment(value)), contracts));

  expect(findings).toEqual(['<ki-button> has undeclared attribute "typo"']);
});

it('S1: discovers nested HTML code nodes in document order', () => {
  const markdown = [
    '> ~~~html',
    '> <p>First</p>',
    '> ~~~',
    '',
    '```html',
    '<p>Second</p>',
    '```',
  ].join('\n');
  expect(exampleCodeBlocks(markdown).map(({ value }) => value)).toEqual([
    '<p>First</p>',
    '<p>Second</p>',
  ]);
});

it('S3: names the app shell navigation without labelling the page wrapper', () => {
  const example = firstHtmlExample(
    new URL('../src/components/ki-app-shell/usage/examples.md', import.meta.url),
  );
  expect(example.querySelector('ki-app-shell')?.getAttribute('label')).toBeNull();
  expect(example.querySelector('ki-sidebar')?.getAttribute('label')).toBe('Workspace routes');
  expect(example.querySelector('ki-app-shell > main h1')?.textContent).toBe('Overview');
});

it('S3: places the top nav brand inside the application header landmark', () => {
  const example = firstHtmlExample(
    new URL('../src/components/ki-top-nav/usage/examples.md', import.meta.url),
  );
  expect(example.querySelector('header > ki-top-nav > a[slot="brand"]')?.textContent).toBe('Kimen');
  expect(example.querySelector('a[href="#content"] + header + main#content')).not.toBeNull();
});
