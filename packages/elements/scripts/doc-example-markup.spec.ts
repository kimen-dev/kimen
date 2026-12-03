// @spec:291-html-doc-examples
import { createFragment } from '@stencil/core/mock-doc';
import { expect, it } from 'vitest';
import {
  contractIssues,
  exampleContainer,
  exampleElements,
} from '../browser-tests/doc-example-markup';

const contracts = new Map([
  ['ki-tabs', { attributes: [], slots: [] }],
  ['ki-tab', { attributes: ['value'], slots: [] }],
  ['ki-copy-button', { attributes: ['value'], slots: [] }],
]);

it.each([
  [
    '<header>Weekly report</header><ki-page-header heading="Release notes"></ki-page-header>',
    'main',
  ],
  ['<script type="application/json">{"markup":"<main>"}</script>', 'main'],
  ['<main>App content</main>', 'div'],
  ['<div role="main">App content</div>', 'div'],
  ['<ki-app-shell></ki-app-shell>', 'div'],
] as const)('S3: renders %s in a %s fixture', (markup, container) => {
  expect(exampleContainer(createFragment(markup))).toBe(container);
});

it('S2: checks pasted markup independently of runtime slot and attribute mutations', () => {
  const html = `<ki-tabs><ki-tab value="overview">Overview</ki-tab></ki-tabs>
    <ki-copy-button value="Copy this"></ki-copy-button>`;
  const authored = createFragment(html);
  const rendered = createFragment(html);
  rendered.querySelector('ki-tab')?.setAttribute('slot', 'tab');
  rendered.querySelector('ki-copy-button')?.setAttribute('tone', 'neutral');

  expect(contractIssues(exampleElements(authored), contracts)).toEqual([]);
  expect(contractIssues(exampleElements(rendered), contracts)).toEqual([
    '<ki-tab> uses undeclared slot "tab" on <ki-tabs>',
    '<ki-copy-button> has undeclared attribute "tone"',
  ]);
});

it('S2: validates authored templates and ignores markup in comments and scripts', () => {
  const authored = createFragment(`
    <!-- <ki-copy-button unknown="ignored"></ki-copy-button> -->
    <script type="application/json">{"html":"<ki-copy-button unknown>"}</script>
    <template>
      <ki-tabs><button slot="tab">Tab</button></ki-tabs>
      <ki-copy-button tone="neutral"></ki-copy-button>
    </template>`);

  expect(contractIssues(exampleElements(authored), contracts)).toEqual([
    '<button> uses undeclared slot "tab" on <ki-tabs>',
    '<ki-copy-button> has undeclared attribute "tone"',
  ]);
});

it('S2: recognises native form attributes only on form-associated components', () => {
  const authored = createFragment(`
    <template><ki-input form="profile" name="name" disabled readonly required></ki-input></template>
    <ki-copy-button form="profile" name="name" disabled readonly></ki-copy-button>
    <ki-input formmethod="post"></ki-input>`);
  const published = new Map(contracts).set('ki-input', { attributes: [], slots: [] });

  expect(contractIssues(exampleElements(authored), published, (tag) => tag === 'ki-input')).toEqual(
    [
      '<ki-input> has undeclared attribute "required"',
      '<ki-copy-button> has undeclared attribute "form"',
      '<ki-copy-button> has undeclared attribute "name"',
      '<ki-copy-button> has undeclared attribute "disabled"',
      '<ki-copy-button> has undeclared attribute "readonly"',
      '<ki-input> has undeclared attribute "formmethod"',
    ],
  );
});
