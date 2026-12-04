import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { exampleCodeBlocks } from '../browser-tests/doc-example-markdown.ts';

const workspace = fileURLToPath(new URL('../../../', import.meta.url));
const documentation = [
  'packages/elements/src/components/*/usage/examples.md',
  'packages/elements/src/components/*/docs/**/*.{md,mdx}',
  'site/docs/src/content/docs/components/**/*.{md,mdx}',
];

function htmlExamples(file) {
  return exampleCodeBlocks(readFileSync(join(workspace, file), 'utf8'))
    .filter(({ lang }) => lang.toLowerCase() === 'html')
    .map(({ value }, index) => ({
      name: `${file} (HTML block ${String(index + 1)})`,
      markup: value,
    }));
}

export const documentedExamples = [...new Set(globSync(documentation, { cwd: workspace }))]
  .sort()
  .flatMap(htmlExamples);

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

export const exampleFixtures = [...documentedExamples, nativeExample];
