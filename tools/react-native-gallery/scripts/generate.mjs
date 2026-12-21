import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { collectFixtures, componentName } from './fixtures.mjs';
import { deviceChecks } from './checklists.mjs';
import { declareDeviceStates, deviceStates } from './device-states.mjs';
import { matrixStateLinks } from './device-state-links.mjs';
import { textMetrics } from './text-metrics.mjs';

const gallery = fileURLToPath(new URL('../', import.meta.url));
const workspace = resolve(gallery, '../..');
const native = join(workspace, 'packages/react-native');
const elements = join(workspace, 'packages/elements');
const tokenSource = join(workspace, 'packages/tokens/tokens');
const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
const manifest = readJson(join(native, 'native-components.json'));
const tags = Object.keys(manifest).sort();
const entries = Object.keys(readJson(join(native, 'package.json')).exports).sort();
const themes = entries.filter((entry) => /^\.\/theme\/[^/]+$/u.test(entry));
if (!tags.length || !themes.length) throw new Error('Expected native components and theme entries');

const examples = await collectFixtures(manifest, native, elements);
const metrics = textMetrics(
  readdirSync(tokenSource, { recursive: true })
    .filter((name) => name.endsWith('.tokens.json'))
    .map((name) => readJson(join(tokenSource, name))),
);
const drawerExamples = examples['ki-drawer'];
const editDrawerIndex = drawerExamples.findIndex(({ props }) => props.heading === 'Edit incident');
if (editDrawerIndex < 0) throw new Error('Missing Edit incident drawer fixture');
const editDrawer = drawerExamples[editDrawerIndex];
// Keep Next state available as the screen-reader focus target when this opens.
drawerExamples.splice(editDrawerIndex, 0, {
  ...editDrawer,
  props: { ...editDrawer.props, heading: 'Non-modal drawer', modal: false, open: true },
});
declareDeviceStates(examples);
// A state without an authored title is named after what sets it apart: its
// attributes and a short label, such as "variant primary · tone success".
function describeExample({ tag, props = {}, children = [] }) {
  if (tag === 'ki-copy-button' && props.feedbackDuration === 0) {
    return props.value === undefined
      ? 'Press Copy code to preview the error glyph.'
      : 'Press the copy action to preview the success glyph.';
  }
  const value = (raw) => {
    const text = String(raw).replaceAll(/\s+/gu, ' ').trim();
    return text.length > 24 ? `${text.slice(0, 23)}…` : text;
  };
  const traits = Object.entries(props)
    .filter(
      ([, raw]) => raw !== false && raw !== undefined && raw !== null && typeof raw !== 'object',
    )
    .map(([name, raw]) => (raw === true ? name : `${name} ${value(raw)}`));
  const label = children.find((child) => typeof child === 'string' && child.trim());
  const parts = [...(label ? [value(label)] : []), ...traits].slice(0, 3);
  return parts.join(' · ');
}

const pages = tags.map((tag) => {
  const states = examples[tag].map((example, index) => {
    if (example.state) return example.state;
    const description = describeExample(example);
    return {
      id: `state-${index + 1}`,
      title: `State ${index + 1}`,
      ...(description ? { description } : {}),
    };
  });
  return {
    tag,
    examples: examples[tag],
    states,
    checks: deviceChecks(tag, manifest[tag].traceability, workspace, states, {
      ...matrixStateLinks[tag],
      ...deviceStates[tag],
    }),
  };
});
const imports = new Set();
const components = tags.map((tag) => {
  const component = componentName(tag);
  if (!entries.includes(`./${tag}`)) throw new Error(`Missing workspace export for ${tag}`);
  imports.add(`import { ${component} } from '@kimen/react-native/${tag}';`);
  return `  '${tag}': ${component},`;
});
const themeEntries = themes.map((entry, index) => {
  const id = entry.split('/').at(-1);
  const selector = `theme${index}`;
  imports.add(
    `import { selectNativeTheme as ${selector} } from '@kimen/react-native/theme/${id}';`,
  );
  const groups = entries
    .filter((group) => group.startsWith(`${entry}/`))
    .map((group, groupIndex) => {
      const binding = `${selector}Group${groupIndex}`;
      imports.add(`import { tokens as ${binding} } from '@kimen/react-native${group.slice(1)}';`);
      return binding;
    });
  return `  { id: '${id}', select: ${selector}, groups: [${groups.join(', ')}] },`;
});

const glyphs = readJson(join(elements, 'vendor/lucide-1.63.0.json')).icons;
const iconNames = new Set();
function collectIcons(node) {
  if (typeof node === 'string') return;
  for (const [name, value] of Object.entries(node.props)) {
    if (
      (name === 'nativeGlyph' ||
        name === 'icon' ||
        name.endsWith('Icon') ||
        name.endsWith('IconName') ||
        name === 'iconName' ||
        (name === 'name' && node.tag === 'ki-icon')) &&
      Object.hasOwn(glyphs, value)
    )
      iconNames.add(value);
  }
  for (const child of [...node.children, ...Object.values(node.slots).flat()]) collectIcons(child);
}
for (const page of pages) for (const example of page.examples) collectIcons(example);
for (const name of [...iconNames].sort())
  imports.add(`import '@kimen/react-native/icons/${name}';`);

const output = join(gallery, 'generated');
mkdirSync(output, { recursive: true });
writeFileSync(
  join(output, 'registry.ts'),
  [
    '// Generated by scripts/generate.mjs.',
    "import type { ComponentType } from 'react';",
    "import type { NativeComponentTag } from '@kimen/react-native/theme';",
    "import type { ThemeEntry } from '../src/model';",
    ...imports,
    '',
    'export const components = {',
    ...components,
    '} satisfies Readonly<Record<NativeComponentTag, ComponentType<never>>>;',
    'export const themes: readonly ThemeEntry[] = [',
    ...themeEntries,
    '];',
    `export const textMetricNames: readonly string[] = ${JSON.stringify(metrics)};`,
    '',
  ].join('\n'),
);
writeFileSync(join(output, 'pages.json'), `${JSON.stringify(pages, null, 2)}\n`);
const glyphWitnesses = Object.fromEntries(
  [...iconNames].sort().map((name) => {
    const shape = /<(?:path|circle|rect|line|polyline|polygon|ellipse)\b([^>]+)>/u.exec(
      glyphs[name],
    );
    const geometry = Object.fromEntries(
      [
        ...(shape?.[1] ?? '').matchAll(
          /\b(d|x|y|x1|x2|y1|y2|cx|cy|r|rx|ry|width|height|points)="([^"]+)"/gu,
        ),
      ].map(([, key, value]) => [key, value]),
    );
    return [name, geometry];
  }),
);
writeFileSync(join(output, 'glyph-witnesses.json'), `${JSON.stringify(glyphWitnesses, null, 2)}\n`);
console.log(
  `Generated ${tags.length} component pages, ${pages.reduce((total, page) => total + page.examples.length, 0)} example states and ${themes.length} themes.`,
);
if (!process.argv.includes('--fixtures-only')) {
  execFileSync(
    process.execPath,
    [
      join(gallery, 'node_modules/jest/bin/jest.js'),
      '--runInBand',
      '--runTestsByPath',
      'tests/checklist-exercises.test.tsx',
    ],
    { cwd: gallery, stdio: 'inherit' },
  );
}
