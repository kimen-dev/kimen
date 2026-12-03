import baseCss from '@kimen/tokens/css/base?raw';
import tokensCss from '@kimen/tokens/css?raw';
import contracts from 'virtual:kimen-doc-example-contracts';
import { auditAccessibility } from './axe-audit';
import { defineWithDependencies } from '../loader/with-dependencies.js';
import { contractIssues, exampleElements } from './doc-example-markup';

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
  const authoredElements = [...exampleElements(authored.content)];
  const tags = new Set(
    [...authoredElements, ...root.querySelectorAll('*')].map(({ localName }) => localName),
  );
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

  // The parsed template stays inert. The registry supplies only the built constructor metadata.
  const issues = contractIssues(authoredElements, contracts, (tag) => {
    const definition = customElements.get(tag) as
      | (CustomElementConstructor & { formAssociated?: boolean })
      | undefined;
    return definition?.formAssociated === true;
  });
  const { violations, untriaged } = await auditAccessibility(root);
  return [
    ...new Set([
      ...issues,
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
