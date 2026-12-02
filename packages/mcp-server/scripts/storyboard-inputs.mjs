/* eslint-disable @nx/enforce-module-boundaries -- Workspace-only compiler inputs for the bundled binary. */
import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

import { buildThemeTokenDefaults, splitTopLevel } from '../../../scripts/lib/css-token-surface.mjs';
import { sceneSchedule } from '../../animation/dist/contracts/scene-definition.js';
import { sceneIssueText, validateScene } from '../../animation/dist/contracts/scene-validation.js';

const animation = new URL('../../animation/', import.meta.url);

async function authoringExample(root, descriptor, gallery) {
  const { id } = descriptor;
  const directory = new URL(`browser-tests/fixtures/references/${id}/`, root);
  const entries = await readdir(directory, { withFileTypes: true }).catch((error) => {
    if (error.code !== 'ENOENT') throw error;
    return [];
  });
  const cases = entries
    .filter((entry) => entry.isDirectory())
    .map(({ name }) => name)
    .sort();
  const invalid = [];
  const check = (data, narration) => {
    const schedule = sceneSchedule(descriptor, data);
    return validateScene(descriptor, {
      type: id,
      data,
      say: Array.isArray(narration) ? narration : schedule.steps.map(([, say]) => say),
    });
  };
  if (gallery) {
    const checked = check(gallery.data, gallery.say);
    if (checked.ok) return checked.value;
    invalid.push(`gallery: ${checked.issues.map(sceneIssueText).join('; ')}`);
  }
  for (const name of cases) {
    const json = await readFile(new URL(`${name}/spec.json`, directory), 'utf8').catch((error) => {
      if (error.code !== 'ENOENT') throw error;
      return undefined;
    });
    if (json === undefined) continue;
    const { data, say } = JSON.parse(json);
    const checked = check(data, say);
    if (checked.ok) return checked.value;
    invalid.push(`${name}: ${checked.issues.map(sceneIssueText).join('; ')}`);
  }
  throw new Error(`Missing valid JSON authoring example for ${id}. ${invalid.join(' ')}`);
}

async function galleryExamples(root, ids) {
  // Bundle trusted build-time gallery modules so JSON imports and inline examples
  // follow the same path. Only their authored JSON reaches the shipped server.
  const entries = [];
  for (const id of ids) {
    const gallery = new URL(`src/components/ki-scene-${id}/gallery.ts`, root);
    try {
      await readFile(gallery);
      entries.push([id, fileURLToPath(gallery)]);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  const modules = entries.map(
    ([, path], index) => `import * as gallery${index} from ${JSON.stringify(path)};`,
  );
  const result = await build({
    bundle: true,
    format: 'esm',
    stdin: {
      contents: `${modules.join('\n')}\nexport default {${entries.map(([id], index) => `${JSON.stringify(id)}: gallery${index}`).join(',')}};`,
      resolveDir: fileURLToPath(root),
      sourcefile: 'scene-galleries.mjs',
    },
    write: false,
  });
  const url = `data:text/javascript;base64,${Buffer.from(result.outputFiles[0].contents).toString('base64')}`;
  const { default: galleries } = await import(url);
  return Object.fromEntries(
    Object.entries(galleries).flatMap(([id, entry]) => {
      const html = entry.default?.html ?? entry.default?.states?.[0]?.html;
      const json =
        typeof html === 'string'
          ? /<script type="application\/json">([^]*?)<\/script>/u.exec(html)?.[1]
          : undefined;
      const example = entry.example ?? (json ? JSON.parse(json) : undefined);
      return example ? [[id, example]] : [];
    }),
  );
}

async function sceneInputs(root) {
  const inventory = JSON.parse(
    await readFile(new URL('generated/scene-descriptors.json', root), 'utf8'),
  );
  const galleries = await galleryExamples(
    root,
    inventory.flatMap(({ optIn, descriptor }) => (optIn ? [descriptor.id] : [])),
  );
  const examples = {};
  const imports = [];
  const renderers = [];
  for (const { descriptor, optIn } of inventory) {
    if (!optIn) continue;
    const { id } = descriptor;
    examples[id] = await authoringExample(root, descriptor, galleries[id]);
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

export async function storyboardModuleSource(root = animation) {
  const [{ imports, renderers, examples }, themes] = await Promise.all([
    sceneInputs(root),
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
