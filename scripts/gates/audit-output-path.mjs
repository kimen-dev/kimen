import { execFileSync, spawnSync } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';

function physicalPath(path) {
  try {
    return realpathSync(path);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return join(physicalPath(dirname(path)), basename(path));
  }
}

const root = realpathSync(process.cwd());
try {
  const path = physicalPath(resolve(process.argv[2]));
  const fromRoot = relative(root, path);
  const outside = isAbsolute(fromRoot) || fromRoot === '..' || fromRoot.startsWith(`..${sep}`);
  if (!outside) {
    const directory = `${fromRoot}/`;
    const ignored = spawnSync('git', ['check-ignore', '--quiet', '--', directory]).status === 0;
    const tracked = execFileSync('git', ['--literal-pathspecs', 'ls-files', '--', directory]);
    if (!fromRoot || !ignored || tracked.length) {
      throw new Error(`Audit directories must be outside the checkout or Git-ignored: ${path}`);
    }
  }
  process.stdout.write(path);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
