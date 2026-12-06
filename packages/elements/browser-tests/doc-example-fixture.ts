import baseCss from '@kimen/tokens/css/base?raw';
import tokensCss from '@kimen/tokens/css?raw';
import contracts from 'virtual:kimen-doc-example-contracts';
import type { ExampleLocation } from './axe-known-findings';
import { defineWithDependencies } from '../loader/with-dependencies.js';
import { auditExampleAccessibility } from './doc-example-axe';
import type { ExampleAudit } from './doc-example-command';
import { contractIssues, exampleElements } from './doc-example-markup';
import type { CapturePaint } from './doc-example-command';

const sceneModules = import.meta.glob<{ defineCustomElement: () => void }>(
  '../../animation/dist/components/ki-*.js',
);

interface ExampleInput {
  html: string;
  modules: readonly string[];
  setupPath?: string;
  location?: ExampleLocation;
  standalone?: boolean;
}

async function prepareExample(
  { html, modules, setupPath, standalone }: ExampleInput,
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
  if (!standalone) {
    const style = document.createElement('style');
    style.textContent = `${tokensCss}\n${baseCss}\n
    body { background: var(--ki-surface-s0); color: var(--ki-text-high-em);
      font-family: var(--ki-typography-family-body); }
    #kimen-doc-example { padding: var(--ki-space-10xl); }`;
    document.head.append(style);
  }

  if (setupPath) {
    try {
      await import(/* @vite-ignore */ setupPath);
    } catch (error) {
      issues.push(pageError(error));
      return;
    }
  }

  if (!standalone) {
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
  }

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
  // Give queued custom-element upgrades a frame to schedule their startup work.
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      resolve();
    });
  });
}

export function auditExample(input: ExampleInput): ExampleAudit {
  const issues: string[] = [];
  const startup = (
    window as Window & {
      kimenDocExampleStartup?: {
        ready: Promise<number>;
        finish: (setup: Promise<void>) => Promise<string[]>;
      };
    }
  ).kimenDocExampleStartup;
  if (!startup) throw new Error('Missing example startup tracker');
  const startupIssues = startup
    .finish(prepareExample(input, issues))
    .catch((error: unknown) => [pageError(error)]);
  return {
    ready: startup.ready,
    async finish() {
      const observed = await startupIssues;
      issues.push(...observed);
      if (observed.some((issue) => issue.startsWith('Detached startup work:'))) return issues;
      const capture = (window as Window & { kimenCaptureLabelPaint?: CapturePaint })
        .kimenCaptureLabelPaint;
      const findings = await auditExampleAccessibility(document.body, input.location, capture);
      return [...new Set([...issues, ...findings])];
    },
  };
}

function pageError(error: unknown): string {
  return `Page error: ${error instanceof Error ? error.message : String(error)}`;
}
