import { expect, it } from 'vitest';
import { createLiveSurface, renderUiSpec } from '../src/index.js';

it('renders a declared editor and passes the host-owned URL scope', () => {
  const surface = document.createElement('main');
  document.body.append(surface);
  const result = renderUiSpec(
    {
      version: 1,
      root: {
        component: 'ki-rich-text-editor',
        props: { label: 'Release notes', format: 'markdown', value: '**Draft**' },
      },
    },
    { surface, allowedUrlOrigins: ['https://kimen.dev'] },
  );
  expect(result.ok).toBe(true);
  const editor = surface.querySelector('ki-rich-text-editor');
  expect(editor?.getAttribute('value')).toBe('**Draft**');
  expect(editor?.getAttribute('data-ki-rich-text-origins')).toBe('["https://kimen.dev"]');
  surface.remove();
});

it('rejects unknown formats and a spec-authored URL scope', () => {
  const surface = document.createElement('main');
  for (const props of [
    { label: 'Draft', format: 'raw' },
    { label: 'Draft', 'data-ki-rich-text-origins': '["https://example.test"]' },
    { value: '<p>Unlabeled</p>' },
  ]) {
    const result = renderUiSpec(
      { version: 1, root: { component: 'ki-rich-text-editor', props } },
      { surface },
    );
    expect(result.ok).toBe(false);
    expect(surface.childNodes).toHaveLength(0);
  }
});

it.each([
  { value: '**New**', format: 'markdown' },
  { format: 'markdown', value: '**New**' },
])('writes the new format before the source of a mounted editor (%j)', (props) => {
  const surface = document.createElement('main');
  const live = createLiveSurface({ surface });
  expect(
    live.apply({
      ops: [
        {
          op: 'insert',
          node: {
            component: 'ki-rich-text-editor',
            id: 'notes',
            props: { label: 'Notes', format: 'html', value: '<p>Draft</p>' },
          },
        },
      ],
    }).ok,
  ).toBe(true);
  const editor = surface.querySelector('ki-rich-text-editor');
  if (!editor) throw new Error('Editor did not mount');
  const observer = new MutationObserver(() => undefined);
  observer.observe(editor, { attributes: true });
  try {
    expect(live.apply({ ops: [{ op: 'set', id: 'notes', props }] }).ok).toBe(true);
    expect(observer.takeRecords().map((record) => record.attributeName)).toEqual([
      'format',
      'value',
    ]);
  } finally {
    observer.disconnect();
  }
});
