import { readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only build step, with the rule the release applies to the tarball.
import { reachablePaths } from '../../../scripts/lib/package-contents.mjs';
import { toPosixPath } from './tokens/paths.mjs';

// The views import their default glyphs through a build alias. The bundler
// resolves it, but tsc copies the import into the declaration, where it names
// a module no application can resolve.
const GLYPH_IMPORT = /^import '#kimen-glyph\/[a-z][a-z0-9-]*';\n/gmu;

/**
 * Leaves in `dist/types` the declarations an application can reach from the
 * exports of `manifest`, without build-only imports. tsc writes one for every
 * source, and the release refuses a tarball with files nothing reaches.
 */
export async function publishDeclarations(root, manifest) {
  const entries = await readdir(join(root, 'dist'), { recursive: true, withFileTypes: true });
  const files = new Map();
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    const file = join(entry.parentPath, entry.name);
    const path = toPosixPath(relative(root, file));
    if (path.startsWith('dist/shared/')) continue;
    const source = await readFile(file, 'utf8');
    const published = path.startsWith('dist/types/') ? source.replace(GLYPH_IMPORT, '') : source;
    if (published !== source) await writeFile(file, published);
    files.set(path, published);
  }
  const reached = reachablePaths(files, manifest, []);
  for (const path of files.keys()) {
    if (path.startsWith('dist/types/') && !reached.has(path)) await rm(join(root, path));
  }
}
