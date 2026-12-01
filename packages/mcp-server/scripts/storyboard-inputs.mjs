/* eslint-disable @nx/enforce-module-boundaries -- Workspace-only compiler inputs for the bundled binary. */
import { readFile } from 'node:fs/promises';

import { buildThemeTokenDefaults, splitTopLevel } from '../../../scripts/lib/css-token-surface.mjs';
import { sceneSchedule } from '../../animation/dist/contracts/scene-definition.js';
import { sceneIssueText, validateScene } from '../../animation/dist/contracts/scene-validation.js';

const animation = new URL('../../animation/', import.meta.url);

async function sceneInputs() {
  const inventory = JSON.parse(
    await readFile(new URL('generated/scene-descriptors.json', animation), 'utf8'),
  );
  const examples = {};
  const imports = [];
  const renderers = [];
  for (const { descriptor, tag, optIn } of inventory) {
    if (!optIn) continue;
    const { id } = descriptor;
    const galleryFile = new URL(`src/components/${tag}/gallery.ts`, animation);
    const { default: gallery } = await import(galleryFile.href);
    const json = /<script type="application\/json">([\s\S]*?)<\/script>/u.exec(gallery.html)?.[1];
    if (!json) throw new Error(`Missing gallery scene spec for ${id}.`);
    const { data } = JSON.parse(json);
    const schedule = sceneSchedule(descriptor, data);
    const spec = { type: id, data, say: schedule.steps.map(([, say]) => say) };
    const checked = validateScene(descriptor, spec);
    if (!checked.ok)
      throw new Error(
        `Invalid gallery example for ${id}: ${checked.issues.map(sceneIssueText).join('; ')}`,
      );
    examples[id] = spec;
    const binding = `scene${renderers.length}`;
    imports.push(
      `import { definition as ${binding} } from '../../../animation/src/scenes/${id}.js';`,
    );
    renderers.push(`${JSON.stringify(id)}: ${binding}`);
  }
  return { imports, renderers, examples };
}

async function sceneThemes() {
  const sheets = new URL('../../tokens/dist/css/', import.meta.url);
  const [onmars, material3] = await Promise.all(
    ['tokens.css', 'tokens.material3.css'].map((file) => readFile(new URL(file, sheets), 'utf8')),
  );
  const defaults = buildThemeTokenDefaults({ onmars, material3 });
  const sceneTokens = [...defaults.keys()].filter((name) => name.startsWith('--ki-scene-'));
  return Object.fromEntries(
    ['onmars', 'material3'].map((theme) => [
      theme,
      Object.fromEntries(
        ['light', 'dark'].map((scheme) => {
          const cache = new Map();
          const resolve = (name) => {
            if (cache.has(name)) return cache.get(name);
            const declaration = defaults.get(name);
            if (!declaration) throw new Error(`Unknown storyboard token ${name}.`);
            const raw =
              (theme === 'material3' && declaration.material3Default) || declaration.default;
            let value = raw;
            if (value.startsWith('light-dark(')) {
              const branches = splitTopLevel(value.slice(11, -1), ',', name);
              value = branches[scheme === 'light' ? 0 : 1].trim();
            }
            value = value.replace(/var\((--ki-[\w-]+)\)/gu, (_, alias) => resolve(alias));
            if (value === 'currentColor') value = resolve('--ki-scene-surface');
            if (value.includes('var('))
              throw new Error(`Unresolved storyboard token ${name}: ${value}`);
            cache.set(name, value);
            return value;
          };
          return [
            scheme,
            Object.fromEntries(
              sceneTokens.map((name) => [name.slice('--ki-scene-'.length), resolve(name)]),
            ),
          ];
        }),
      ),
    ]),
  );
}

export async function storyboardModuleSource() {
  const [{ imports, renderers, examples }, themes] = await Promise.all([
    sceneInputs(),
    sceneThemes(),
  ]);
  return [
    '// Generated from the Animation descriptors, scene examples and token stylesheets.',
    "import type { SceneDefinition } from '../../../animation/src/engine/stage.js';",
    ...imports,
    `export const sceneDefinitions: Readonly<Record<string, SceneDefinition<unknown>>> = {${renderers.join(',')}};`,
    `export const sceneExamples: Readonly<Record<string, unknown>> = ${JSON.stringify(examples)};`,
    `export const storyboardThemes = ${JSON.stringify(themes)} as const;`,
    '',
  ].join('\n');
}
