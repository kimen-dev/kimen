// @spec:323-ki-option-group
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createFragment } from '@stencil/core/mock-doc';
import { renderToString } from '../dist/hydrate/index.mjs';

test('S13: without scripts the groups fall back to optgroups of a native select', async () => {
  const { html } = await renderToString(
    `<ki-select label="Chapter" name="chapter" value="method">
      <ki-option-group label="Part one">
        <ki-option value="intro">Introduction</ki-option>
        <ki-option value="scope">Scope</ki-option>
      </ki-option-group>
      <ki-divider></ki-divider>
      <ki-option-group label="Part two">
        <ki-option value="method">Method<span slot="end">connected</span></ki-option>
      </ki-option-group>
      <span slot="footer">Drafts are not billed</span>
    </ki-select>`,
    { fullDocument: false, removeUnusedStyles: false },
  );
  const shadow = createFragment(html)
    .querySelector('ki-select')
    ?.querySelector('template')?.content;
  const groups = [...(shadow?.querySelectorAll('select.native-fallback optgroup') ?? [])];
  assert.deepEqual(
    groups.map((group) => group.getAttribute('label')),
    ['Part one', 'Part two'],
  );
  assert.deepEqual(
    groups.map((group) =>
      [...group.querySelectorAll('option')].map((option) => [
        option.getAttribute('value'),
        option.textContent?.trim(),
      ]),
    ),
    [
      [
        ['intro', 'Introduction'],
        ['scope', 'Scope'],
      ],
      [['method', 'Method']],
    ],
  );
});
