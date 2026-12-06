import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { exampleCodeBlocks } from '../browser-tests/doc-example-markdown.ts';
import { browserFixtures } from './ssr-fixtures.ts';

// The full Node sweep took 299 seconds locally. Budget for twice the
// three-times-slower CI estimate, plus two minutes of headroom.
export const SSR_MATRIX_TIMEOUT = 1_920_000;

const workspace = fileURLToPath(new URL('../../../', import.meta.url));
const documentation = [
  'packages/elements/src/components/*/usage/examples.md',
  'packages/elements/src/components/*/docs/**/*.{md,mdx}',
  'site/docs/src/content/docs/components/**/*.{md,mdx}',
];
const publishedDocumentation = [
  'docs/**/*.{md,mdx}',
  'plugins/kimen/**/*.{md,mdx}',
  'site/docs/src/content/docs/**/*.{md,mdx}',
];
const kimenMarkup = /<ki-[a-z][a-z0-9-]*[\s/>]/u;

function htmlExamples(file) {
  return exampleCodeBlocks(readFileSync(join(workspace, file), 'utf8'))
    .filter(({ lang }) => lang.toLowerCase() === 'html')
    .map(({ value }, index) => ({
      name: `${file} (HTML block ${String(index + 1)})`,
      markup: value,
    }));
}

const componentDocs = new Set(globSync(documentation, { cwd: workspace }));
export const documentedExamples = [
  ...new Set([...componentDocs, ...globSync(publishedDocumentation, { cwd: workspace })]),
]
  .sort()
  .flatMap((file) =>
    htmlExamples(file).filter(({ markup }) => componentDocs.has(file) || kimenMarkup.test(markup)),
  );

export const scriptedActionExamples = ['ki-tree', 'ki-segmented-control'].map((tag) => {
  const example = documentedExamples.find(({ name }) =>
    name.startsWith(`packages/elements/src/components/${tag}/usage/examples.md (HTML block 1)`),
  );
  if (!example) throw new Error(`Missing the first documented example for ${tag}`);
  return example.markup;
});

// The catalog's intrinsic entries use authored document markup directly.
const nativeExample = {
  name: 'catalog native HTML',
  markup: `<main><h1>Settings</h1><nav aria-label="Settings"><ol><li>Account</li></ol></nav>
    <article><h2>Account</h2><section><h3>Preferences</h3><div><h4>Language</h4>
    <p><strong>English</strong> is the <em>default</em>.</p><img src="/status.svg" alt="Enabled"></div>
    </section></article><aside>Changes are saved automatically.</aside>
    <table><caption>Preferences</caption><thead><tr><th>Label</th></tr></thead>
    <tbody><tr><td>Topic</td></tr></tbody></table></main>`,
};

const firstPaintScenarios = [
  'dialog',
  'anchored-overlays',
  'drawer-modal',
  'drawer-nonmodal',
  'validation',
  'textarea',
  'prompt-input',
  'transcript',
  'initial-search',
  'initial-toaster',
  'disabled-checkbox-group',
].map((name) => ({ name: `SSR fixture ${name}`, markup: browserFixtures[name].document }));

export const exampleFixtures = [...documentedExamples, nativeExample, ...firstPaintScenarios];

export function containsOpeningTag(markup, tag) {
  const opening = `<${tag}`;
  for (
    let start = markup.indexOf(opening);
    start !== -1;
    start = markup.indexOf(opening, start + 1)
  ) {
    const next = markup[start + opening.length];
    if (next !== undefined && /[\s>/]/u.test(next)) return true;
  }
  return false;
}
