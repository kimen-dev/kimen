// @spec:239-ki-rich-text-editor
import { createLiveSurface, renderUiSpec } from '@kimen/catalog';
import { afterEach, expect, it } from 'vitest';
import { createKimenSurfaceResource } from '../src/index.js';

let frame: HTMLIFrameElement | undefined;

afterEach(() => frame?.remove());

async function mountSurface(): Promise<HTMLElement> {
  frame = document.createElement('iframe');
  frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms');
  frame.srcdoc = createKimenSurfaceResource('rich-text-editor').text;
  document.body.append(frame);
  await expect
    .poll(() => Boolean(frame?.contentWindow?.customElements.get('ki-rich-text-editor')))
    .toBe(true);
  const document_ = frame.contentDocument;
  if (!document_) throw new Error('The surface document did not load');
  const surface = document_.createElement('main');
  document_.body.replaceChildren(surface);
  return surface;
}

function mountedEditor(surface: HTMLElement) {
  const host = surface.querySelector<HTMLElement & { value: string }>('ki-rich-text-editor');
  if (!host) throw new Error('Editor did not mount');
  return {
    host,
    editor: () => host.shadowRoot?.querySelector('[role="textbox"]'),
  };
}

it.each([
  { value: '**New**', format: 'markdown' },
  { format: 'markdown', value: '**New**' },
])('parses a mounted live update in the incoming format (%j)', async (props) => {
  const surface = await mountSurface();
  const live = createLiveSurface({ surface });
  expect(
    live.apply({
      ops: [
        {
          op: 'insert',
          node: {
            component: 'ki-rich-text-editor',
            id: 'notes',
            props: { label: 'Draft', format: 'html', value: '<p>Draft</p>' },
          },
        },
      ],
    }).ok,
  ).toBe(true);
  const { host, editor } = mountedEditor(surface);
  await expect.poll(() => editor()?.textContent).toBe('Draft');
  expect(live.apply({ ops: [{ op: 'set', id: 'notes', props }] }).ok).toBe(true);
  await expect.poll(() => editor()?.querySelector('strong')?.textContent).toBe('New');
  expect(editor()?.textContent).toBe('New');
  expect(host.value).toBe('**New**');
});

it('S16 sanitizes initial and mounted guarded drafts through export and reparse', async () => {
  const surface = await mountSurface();
  const allowedUrlOrigins = ['https://kimen.dev'];
  const source = (text: string) =>
    `<p><b style="color:red">&lt;i&gt;${text}&lt;/i&gt;</b> ` +
    '<a href="https://kimen.dev/guide?a=1&amp;b=2" target="_blank">Guide</a> ' +
    '<a href="https://other.example/guide">External</a> <a href="/relative">Relative</a> ' +
    '<a href="d&#97;ta:text/plain,notes">Blocked</a><!--comment--></p>' +
    '<template><p>Template</p></template>' +
    '<svg><foreignObject><p>Foreign</p></foreignObject></svg>' +
    '<math><mtext><span>Math</span></mtext></math>';
  const node = {
    component: 'ki-rich-text-editor',
    id: 'notes',
    props: { label: 'Draft', value: source('Initial') },
  };
  const verify = async (text: string) => {
    const { host, editor } = mountedEditor(surface);
    const plain = `<i>${text}</i> Guide External Relative Blocked`;
    await expect.poll(() => editor()?.textContent).toBe(plain);
    const template = surface.ownerDocument.createElement('template');
    template.innerHTML = host.value;
    for (const root of [template.content, editor()]) {
      expect(root?.textContent).toBe(plain);
      expect(
        [...(root?.querySelectorAll('*') ?? [])].map((node) => [
          node.localName,
          node.getAttributeNames(),
        ]),
      ).toEqual([
        ['p', []],
        ['strong', []],
        ['a', root === template.content ? ['href'] : ['href', 'tabindex']],
      ]);
      expect(root?.querySelector('a')?.getAttribute('href')).toBe(
        'https://kimen.dev/guide?a=1&b=2',
      );
      if (!root) throw new Error('Missing draft');
      expect(
        surface.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_COMMENT).nextNode(),
      ).toBeNull();
    }
  };
  expect(renderUiSpec({ version: 1, root: node }, { surface, allowedUrlOrigins }).ok).toBe(true);
  await verify('Initial');

  surface.replaceChildren();
  const live = createLiveSurface({ surface, allowedUrlOrigins });
  expect(live.apply({ ops: [{ op: 'insert', node }] }).ok).toBe(true);
  await verify('Initial');
  const { host } = mountedEditor(surface);
  expect(
    live.apply({
      ops: [{ op: 'set', id: 'notes', props: { value: source('Updated') } }],
    }).ok,
  ).toBe(true);
  expect(mountedEditor(surface).host).toBe(host);
  await verify('Updated');
});
