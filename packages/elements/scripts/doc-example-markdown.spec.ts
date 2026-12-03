// @spec:291-html-doc-examples
import { createFragment } from '@stencil/core/mock-doc';
import { expect, it } from 'vitest';
import { exampleCodeBlocks } from '../browser-tests/doc-example-markdown';
import { contractIssues, exampleElements } from '../browser-tests/doc-example-markup';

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
