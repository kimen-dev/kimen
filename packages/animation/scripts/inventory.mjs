import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only template shared with the component generator.
import facadeTemplate from '../../../tools/kimen-plugin/src/generators/component/scene-facade.js';

const packageRoot = fileURLToPath(new URL('../', import.meta.url));
const templateFile = new URL(
  '../../../tools/kimen-plugin/src/generators/component/files-animation-component/__name__.tsx.template',
  import.meta.url,
);

export async function sceneInventory() {
  const sources = await readdir(join(packageRoot, 'src/scenes'), { withFileTypes: true });
  const ids = sources
    .filter((entry) => entry.isFile() && /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*\.ts$/u.test(entry.name))
    .map(({ name }) => name.slice(0, -3))
    .sort();
  const components = await readdir(join(packageRoot, 'src/components'), { withFileTypes: true });
  const tags = components
    .filter((entry) => entry.isDirectory() && entry.name.startsWith('ki-scene-'))
    .map(({ name }) => name)
    .sort();
  if (JSON.stringify(tags) !== JSON.stringify(ids.map((id) => `ki-scene-${id}`))) {
    throw new Error('Animation scene sources and component directories must agree');
  }
  return Promise.all(
    ids.map(async (id) => {
      const tag = `ki-scene-${id}`;
      return componentEntry(tag, id);
    }),
  );
}

async function componentEntry(tag, id) {
  const className = tag
    .split('-')
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join('');
  const directory = join(packageRoot, 'src/components', tag);
  const metadata = JSON.parse(await readFile(join(directory, 'component.json'), 'utf8'));
  if (!metadata.spec || typeof metadata.catalog !== 'boolean')
    throw new Error(`Invalid metadata for ${tag}`);
  return {
    id,
    tag,
    className,
    metadata,
    directory,
    distModule: `./dist/components/${tag}.js`,
    publicSubpath: `./${tag}`,
    types: `./dist/components/${tag}.d.ts`,
  };
}

export async function animationInventory() {
  return [await componentEntry('ki-explainer', 'explainer'), ...(await sceneInventory())];
}

export async function writeSceneFacades() {
  const template = await readFile(templateFile, 'utf8');
  const scenes = await sceneInventory();
  for (const { id, tag, className, directory } of await sceneInventory()) {
    const replacements = { name: tag, className, ...facadeTemplate.sceneFacadeVariables(id) };
    const source = template.replace(/<%= (\w+) %>/gu, (_, name) => replacements[name]);
    const facade = join(directory, `${tag}.tsx`);
    const current = await readFile(facade, 'utf8').catch((error) => {
      if (error.code !== 'ENOENT') throw error;
      return null;
    });
    if (source !== current) await writeFile(facade, source);
  }

  const registry = [
    '// Generated from the Animation scene inventory.',
    'export const sceneLoaders = {',
    ...scenes
      .filter(({ id }) => id !== 'custom')
      .map(({ id }) => {
        const key = id.includes('-') ? `'${id}'` : id;
        return `  ${key}: () => import('./scenes/${id}.js'),`;
      }),
    '} as const;',
    '',
  ].join('\n');
  await writeFile(join(packageRoot, 'src/scene-loaders.ts'), registry);
}
