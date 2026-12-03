import baseCss from '@kimen/tokens/css/base?raw';
import tokensCss from '@kimen/tokens/css?raw';
import type axe from 'axe-core';
import contracts from 'virtual:kimen-doc-example-contracts';
import { auditAxe, axeCheckMessageKey, svgTextContrastAudit } from './axe-audit';
import {
  type AxeFinding,
  axeFindingKey,
  type ExampleLocation,
  reviewAxeFindings,
} from './axe-known-findings';
import { defineWithDependencies } from '../loader/with-dependencies.js';
import { contractIssues, exampleElements } from './doc-example-markup';

const sceneModules = import.meta.glob<{ defineCustomElement: () => void }>(
  '../../animation/dist/components/ki-*.js',
);

interface ExampleInput {
  html: string;
  modules: readonly string[];
  setupPath?: string;
  location?: ExampleLocation;
}

async function prepareExample(
  { html, modules, setupPath }: ExampleInput,
  issues: string[],
): Promise<void> {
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
      issues.push(pageError(error));
      return;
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
  issues.push(
    ...contractIssues(authoredElements, contracts, (tag) => {
      const definition = customElements.get(tag) as
        | (CustomElementConstructor & { formAssociated?: boolean })
        | undefined;
      return definition?.formAssociated === true;
    }),
  );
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
}

export async function auditExample(input: ExampleInput): Promise<string[]> {
  const issues: string[] = [];
  const startup = (
    window as Window & {
      kimenDocExampleStartup?: { finish: (setup: Promise<void>) => Promise<string[]> };
    }
  ).kimenDocExampleStartup;
  if (!startup) throw new Error('Missing example startup tracker');
  const detached = await startup.finish(prepareExample(input, issues));
  if (detached.length) return [...issues, ...detached];
  // The rendered document includes overlays and nodes that scripts place outside the snippet.
  const findings = exampleFindings(await auditAxe(document.body));
  const { unresolved, stale } = reviewAxeFindings(
    input.location,
    findings.filter(({ svgContrast }) => svgContrast === undefined),
  );
  return [
    ...new Set([
      ...issues,
      ...findings
        .filter(({ svgContrast }) => svgContrast === false)
        .map(({ diagnostic }) => diagnostic),
      ...unresolved.map(({ diagnostic }) => diagnostic),
      ...stale.map(
        ({ rule, check, selector }) =>
          `Stale axe exception ${axeFindingKey(rule, check)} on ${JSON.stringify(selector)}`,
      ),
    ]),
  ];
}

function exampleFindings({ violations, incomplete }: axe.AxeResults): (AxeFinding & {
  diagnostic: string;
  svgContrast: boolean | undefined;
})[] {
  const measureSvg = svgTextContrastAudit();
  return [
    ...violations.flatMap(({ id, nodes }) =>
      nodes.map(({ target, failureSummary, element }) => ({
        key: id,
        target,
        svgContrast: measureSvg(id, element),
        diagnostic: `axe ${id} on ${target.join(' ')}: ${failureSummary ?? ''}`,
      })),
    ),
    ...incomplete.flatMap(({ id, nodes }) => {
      if (!nodes.length) {
        return [
          {
            key: axeFindingKey(id, 'unspecified'),
            target: [],
            svgContrast: undefined,
            diagnostic: `Unverified axe finding ${id} without a node`,
          },
        ];
      }
      return nodes.flatMap(({ target, any, all, none, element }) => {
        const checks = [...any, ...all, ...none];
        const svgContrast = measureSvg(id, element);
        return (checks.length ? checks : [undefined]).map((check) => {
          const key = axeFindingKey(id, axeCheckMessageKey(check?.data));
          return {
            key,
            target,
            svgContrast,
            diagnostic: `Unverified axe finding ${key} on ${JSON.stringify(target)}`,
          };
        });
      });
    }),
  ];
}

function pageError(error: unknown): string {
  return `Page error: ${error instanceof Error ? error.message : String(error)}`;
}
