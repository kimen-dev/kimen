/* eslint-disable @nx/enforce-module-boundaries -- Workspace-only compiler and documentation tools, excluded from the package. */
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import {
  buildManifest,
  normalizeDocs,
  serializeJson,
} from '../../elements/scripts/agent-surfaces.mjs';
import { writeLoader } from '../../elements/scripts/write-loader.mjs';
import { normalizePackageDeclarations } from '../../elements/scripts/normalize-declaration-specifiers.mjs';
import { prunePackageOutputs } from '../../elements/scripts/prune-package-outputs.mjs';
import { canonicalJson } from '../../../scripts/lib/canonical-json.mjs';
import { createPublicApiSnapshot } from '../../../scripts/lib/public-api.mjs';
import { splitPublicApiSnapshot } from '../../../scripts/lib/public-api-storage.mjs';
import {
  buildScenePackageSurface,
  completeCemMethodSignatures,
} from '../../../scripts/lib/public-api-snapshot.mjs';
import { animationInventory } from './inventory.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const generated = join(root, 'generated');
const pkg = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
const docs = normalizeDocs(JSON.parse(await readFile(join(generated, 'docs.json'), 'utf8')), {
  packageRoot: root,
});
const components = await animationInventory();
const { assertSceneDescriptor, sceneParts } = await import('../dist/contracts/scene-definition.js');
const { sceneSchema } = await import('../dist/contracts/scene-schema.js');
const { explainerSchema } = await import('../dist/contracts/explainer-schema.js');
const definitions = [];
const sceneTokens = JSON.parse(
  await readFile(join(root, '../tokens/tokens/component/scene.tokens.json'), 'utf8'),
).ki.scene;
const cssProperties = Object.keys(sceneTokens)
  .sort()
  .map((suffix) => ({
    name: `--ki-scene-${suffix}`,
    docs: sceneTokens[suffix].$description,
  }));
for (const scene of components) {
  const component = docs.components.find(({ tag }) => tag === scene.tag);
  if (!component) throw new Error(`Missing Stencil metadata for ${scene.tag}`);
  const parts = ['stage', 'caption', 'controls', 'timeline', 'frame'];
  component.styles = cssProperties;
  if (scene.tag === 'ki-explainer') {
    parts.push('scene-position');
  } else {
    const {
      definition: { descriptor },
    } = await import(pathToFileURL(join(root, 'dist/scenes', `${scene.id}.js`)));
    assertSceneDescriptor(descriptor);
    if (descriptor.id !== scene.id) throw new Error(`Descriptor ID diverges from ${scene.tag}`);
    parts.push(...sceneParts(descriptor));
    component.docsTags.push(
      { name: 'whenToUse', text: descriptor.use },
      { name: 'whenNotToUse', text: descriptor.avoid },
    );
    definitions.push({
      tag: scene.tag,
      optIn: scene.metadata.catalog,
      descriptor,
      schema: sceneSchema(descriptor),
    });
  }
  component.parts = [...new Set(parts)].map((name) => ({ name, docs: `Scene part ${name}.` }));
}
const explainer = {
  optIn: components.find(({ tag }) => tag === 'ki-explainer')?.metadata.catalog === true,
  schema: explainerSchema(definitions.filter(({ optIn }) => optIn).map(({ schema }) => schema)),
};
docs.components.sort((left, right) => left.tag.localeCompare(right.tag, 'en'));
const manifest = completeCemMethodSignatures({
  manifest: buildManifest(docs, { packageExports: pkg.exports }),
  docs,
});
const barrel = await readFile(join(root, 'dist/components/index.js'), 'utf8');
const runtimeChunk = [
  ...barrel.matchAll(/export\s*\{([^}]+)\}\s*from\s*['"]\.\/([^'"]+)['"]/gu),
].find((match) => /(?:^|[\s,])setNonce(?:$|[\s,])/u.test(match[1]))?.[2];
if (!runtimeChunk) throw new Error('Missing Animation Stencil runtime export');
const loaderDir = join(root, 'loader');
await mkdir(loaderDir, { recursive: true });
await writeFile(
  join(loaderDir, 'index.d.ts'),
  `export interface AnimationLoaderOptions {
  exclude?: readonly string[];
}
/** Register Animation elements encountered in this document and in later insertions. */
export declare function defineCustomElements(window?: Window, options?: AnimationLoaderOptions): Promise<void>;
/** Set the nonce applied to injected styles. */
export declare function setNonce(nonce: string): void;
/** Retained for compatibility with the registration loader. */
export declare function applyPolyfills(): Promise<void>;
`,
);
await writeLoader({ packageRoot: root, components, runtimeChunk });
await normalizePackageDeclarations({
  packageRoot: root,
  workspaceRoot: fileURLToPath(new URL('../../../', import.meta.url)),
});
await Promise.all([
  writeFile(join(generated, 'docs.json'), serializeJson(docs)),
  writeFile(join(generated, 'custom-elements.json'), serializeJson(manifest)),
  writeFile(join(generated, 'scene-descriptors.json'), canonicalJson(definitions)),
  writeFile(join(generated, 'explainer.json'), canonicalJson(explainer)),
  ...['cdn.js', 'index.cjs.js', 'index.es2017.js', 'package.json'].map((name) =>
    rm(join(loaderDir, name), { force: true }),
  ),
]);

const browserBaseline = ['chromium', 'firefox', 'safari'];
const api = createPublicApiSnapshot({
  browserBaseline,
  packages: {
    [pkg.name]: buildScenePackageSurface({
      packageJson: pkg,
      packageRoot: root,
      docs,
      manifest,
      componentSubpaths: components.map(({ publicSubpath, distModule, types }) => ({
        publicSubpath,
        import: distModule,
        types,
      })),
    }),
  },
});
const publicApi = join(generated, 'public-api');
await rm(publicApi, { recursive: true, force: true });
await mkdir(join(publicApi, 'components'), { recursive: true });
for (const [file, contents] of splitPublicApiSnapshot(api, pkg.name)) {
  await writeFile(join(publicApi, file), contents);
}

await prunePackageOutputs({
  packageRoot: root,
  workspaceRoot: fileURLToPath(new URL('../../../', import.meta.url)),
});
