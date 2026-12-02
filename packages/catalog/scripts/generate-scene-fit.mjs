/* eslint-disable @nx/enforce-module-boundaries -- Workspace-only compiler inputs for the scene fit runtime. */
import { copyFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { sceneThemes } from '../../animation/scripts/storyboard-themes.mjs';

const animation = new URL('../../animation/', import.meta.url);
const dist = new URL('../dist/', import.meta.url);

/** Bundle trusted Stage definitions for the opt-in authoring validator. */
export async function generateSceneFit(scenes) {
  const { onmars } = await sceneThemes();
  const imports = [
    "import { inspectSceneTextFit } from './src/storyboard/scene-fit.ts';",
    ...scenes.map(
      ({ descriptor }, index) =>
        `import { definition as scene${index} } from './src/scenes/${descriptor.id}.ts';`,
    ),
  ];
  const entries = scenes.map(
    ({ descriptor }, index) => `${JSON.stringify(descriptor.id)}: scene${index}`,
  );
  const source = `${imports.join('\n')}
    const definitions = { ${entries.join(', ')} };
    const defaultTheme = ${JSON.stringify(onmars.light)};
    export const fitLayout = (spec, describe = false, locale) =>
      inspectSceneTextFit(definitions[spec.type], spec, defaultTheme, describe, locale);
  `;
  await mkdir(dist, { recursive: true });
  await build({
    stdin: { contents: source, resolveDir: fileURLToPath(animation), sourcefile: 'scene-fit.ts' },
    absWorkingDir: fileURLToPath(animation),
    bundle: true,
    format: 'esm',
    minify: true,
    platform: 'neutral',
    target: 'es2022',
    outfile: fileURLToPath(new URL('scene-fit-runtime.js', dist)),
  });
  await copyFile(
    new URL('../src/scene-fit-runtime.d.ts', import.meta.url),
    new URL('scene-fit-runtime.d.ts', dist),
  );
}
