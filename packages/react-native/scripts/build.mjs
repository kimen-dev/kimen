import { readFile } from 'node:fs/promises';
import { realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

import { nativeRoot, sharedAliases, checkSharedLogic, workspace } from './shared-logic.mjs';

const require = createRequire(import.meta.url);
// The scaffold runs before its dev dependencies are linked. The monorepo's
// existing build-tool installation uses the same pinned version.
const { build } = require(
  require.resolve('esbuild', {
    paths: [nativeRoot, join(workspace, 'packages/mcp-server')],
  }),
);
const read = async (name) => JSON.parse(await readFile(join(nativeRoot, name), 'utf8'));
const manifest = await read('native-components.json');
const pkg = await read('package.json');
const portableSources = checkSharedLogic();
const nativeTokens = join(workspace, 'packages/tokens/dist/react-native/index.js');
const nativeSource = realpathSync(join(nativeRoot, 'src'));

const entries = Object.fromEntries(
  Object.entries(manifest).map(([tag, { status }]) =>
    status === 'landed'
      ? [tag, join(nativeRoot, 'src', `${tag}.tsx`)]
      : [`contracts/${tag}`, join(nativeRoot, 'src/generated', `${tag}.ts`)],
  ),
);
for (const [alias, file] of Object.entries(sharedAliases)) {
  entries[alias.replaceAll('#kimen-shared/', 'shared/')] = file;
}
await build({
  absWorkingDir: nativeRoot,
  entryPoints: entries,
  outdir: join(nativeRoot, 'dist'),
  bundle: true,
  format: 'esm',
  platform: 'neutral',
  target: 'es2022',
  splitting: true,
  external: Object.keys(pkg.peerDependencies),
  plugins: [
    {
      name: 'reviewed-source-boundary',
      setup(builder) {
        // esbuild uses Go regex syntax, which has no JavaScript unicode flag.
        builder.onLoad({ filter: /./, namespace: 'file' }, ({ path }) => {
          const source = realpathSync(path);
          if (
            source === nativeTokens ||
            source.startsWith(nativeSource + '/') ||
            portableSources.has(source)
          ) {
            return undefined;
          }
          return { errors: [{ text: `Unreviewed native runtime source ${path}` }] };
        });
      },
    },
  ],
  alias: {
    ...sharedAliases,
    '@kimen/tokens/react-native': nativeTokens,
  },
});
