import baseCss from '@kimen/tokens/css/base?raw';
import tokensCss from '@kimen/tokens/css?raw';
import contracts from 'virtual:kimen-doc-example-contracts';
import { auditAccessibility } from './axe-audit';
import { defineWithDependencies } from '../loader/with-dependencies.js';

// These are attributes of HTML elements, independent of the component API.
const globals = new Set(
  'accesskey autocapitalize autocorrect autofocus class contenteditable dir draggable enterkeyhint exportparts hidden id inert inputmode is itemid itemprop itemref itemscope itemtype lang nonce part popover role slot spellcheck style tabindex title translate virtualkeyboardpolicy writingsuggestions'.split(
    ' ',
  ),
);

function contractIssues(root: ParentNode): string[] {
  return Array.from(root.querySelectorAll('*')).flatMap((node) => {
    const tag = node.localName;
    const issues: string[] = [];
    if (tag.startsWith('ki-')) {
      const component = contracts.get(tag);
      if (!component) issues.push(`Unknown component <${tag}>`);
      else {
        for (const attr of node.getAttributeNames()) {
          if (
            !globals.has(attr) &&
            !/^(aria|data)-/u.test(attr) &&
            !(attr.startsWith('on') && attr in node) &&
            !component.attributes.includes(attr)
          ) {
            issues.push(`<${tag}> has undeclared attribute "${attr}"`);
          }
        }
      }
    }
    const parent = node.parentElement?.localName;
    const slot = node.getAttribute('slot');
    if (slot !== null && parent?.startsWith('ki-')) {
      if (!contracts.get(parent)?.slots.includes(slot)) {
        issues.push(`<${tag}> uses undeclared slot "${slot}" on <${parent}>`);
      }
    }
    if (node instanceof HTMLTemplateElement) issues.push(...contractIssues(node.content));
    return issues;
  });
}

const sceneModules = import.meta.glob<{ defineCustomElement: () => void }>(
  '../../animation/dist/components/ki-*.js',
);

export async function auditExample(html: string): Promise<string[]> {
  const root = document.getElementById('kimen-doc-example');
  if (!root) throw new Error('Missing example surface');
  const authored = document.createElement('template');
  authored.innerHTML = html;
  // Like the docs page, ordinary snippets live inside a main landmark.
  // Standalone layouts supply their own main and keep it at the document level.
  if (!authored.content.querySelector('main, [role="main"], ki-app-shell')) {
    root.setAttribute('role', 'main');
  }
  const issues = contractIssues(authored.content);
  const tags = new Set(Array.from(root.querySelectorAll('*'), ({ localName }) => localName));
  const style = document.createElement('style');
  style.textContent = `${tokensCss}\n${baseCss}\n
    body { background: var(--ki-surface-s0); color: var(--ki-text-high-em);
      font-family: var(--ki-typography-family-body); }
    #kimen-doc-example { padding: var(--ki-space-10xl); }`;
  document.head.append(style);

  // show() creates these two components. The toaster guide calls out both registrations.
  if (tags.has('ki-toaster')) {
    tags.add('ki-toast');
    tags.add('ki-button');
  }
  await Promise.all([
    defineWithDependencies(
      [...tags].filter((tag) => contracts.get(tag)?.packageName === 'elements'),
    ),
    ...[...tags]
      .filter((tag) => contracts.get(tag)?.packageName === 'animation')
      .map(async (tag) => {
        const load = sceneModules[`../../animation/dist/components/${tag}.js`];
        if (!load) throw new Error(`Missing built module for <${tag}>`);
        (await load()).defineCustomElement();
      }),
  ]);

  const { violations, untriaged } = await auditAccessibility(root);
  return [
    ...new Set([
      ...issues,
      ...contractIssues(root),
      ...violations.flatMap(({ id, nodes }) =>
        nodes.map(
          ({ target, failureSummary }) =>
            `axe ${id} on ${target.join(' ')}: ${failureSummary ?? ''}`,
        ),
      ),
      ...untriaged.map(({ key, target }) => `Unverified axe finding ${key} on ${target}`),
    ]),
  ];
}
