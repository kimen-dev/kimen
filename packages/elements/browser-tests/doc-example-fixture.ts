import baseCss from '@kimen/tokens/css/base?raw';
import tokensCss from '@kimen/tokens/css?raw';
import contracts from 'virtual:kimen-doc-example-contracts';
import { auditAccessibility } from './axe-audit';
import { defineWithDependencies } from '../loader/with-dependencies.js';
import { contractIssues, exampleElements } from './doc-example-markup';

const sceneModules = import.meta.glob<{ defineCustomElement: () => void }>(
  '../../animation/dist/components/ki-*.js',
);

export async function auditExample({
  html,
  modules,
  setupPath,
}: {
  html: string;
  modules: readonly string[];
  setupPath?: string;
}): Promise<string[]> {
  const root = document.getElementById('kimen-doc-example');
  if (!root) throw new Error('Missing example surface');
  const authored = document.createElement('template');
  authored.innerHTML = html;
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

  if (setupPath) {
    try {
      await import(/* @vite-ignore */ setupPath);
    } catch (error) {
      return [pageError(error)];
    }
  }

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
  // Import the same URLs as the parser. The module registry shares their evaluation,
  // so this waits for top-level await and reports rejections without rerunning setup.
  const setup = await Promise.allSettled(
    modules.map((path) => import(/* @vite-ignore */ new URL(path, document.baseURI).href)),
  );
  for (const result of setup) {
    if (result.status === 'rejected') issues.push(pageError(result.reason));
  }
  // Classic scripts and modules can expose startup work they launched separately.
  try {
    await (window as Window & { kimenDocExampleSetup?: PromiseLike<unknown> }).kimenDocExampleSetup;
  } catch (error) {
    issues.push(pageError(error));
  }
  // The rendered document includes overlays and nodes that scripts place outside the snippet.
  const { violations, untriaged } = await auditAccessibility(document.body);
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

function pageError(error: unknown): string {
  return `Page error: ${error instanceof Error ? error.message : String(error)}`;
}
