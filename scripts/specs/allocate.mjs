import { spawn, spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { performance } from 'node:perf_hooks';
import { clearTimeout, setTimeout } from 'node:timers';

const prLookupMs = 5000;

function specNumber(name) {
  if (/^\d{8}-\d{6}-/u.test(name)) return 0;
  const number = Number(/^(\d{3,})-/u.exec(name)?.[1]);
  return Number.isSafeInteger(number) ? number : 0;
}

function localSpecs() {
  try {
    return readdirSync('specs', { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name);
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

function originSpecs() {
  const options = { encoding: 'utf8', env: { ...process.env, GIT_NO_LAZY_FETCH: '1' } };
  const refs = spawnSync(
    'git',
    ['for-each-ref', '--format=%(objectname)', 'refs/remotes/origin/'],
    options,
  );
  const commits = new Set(
    (refs.stdout ?? '').split('\n').filter((oid) => /^[0-9a-f]{40,64}$/u.test(oid)),
  );
  const claims = [];
  for (const oid of commits) {
    const tree = spawnSync('git', ['ls-tree', '-dz', '--name-only', `${oid}:specs`], options);
    if (tree.status === 0) claims.push(...tree.stdout.split('\0'));
  }
  return claims;
}

async function gh(endpoint, query, deadline) {
  const remaining = deadline - performance.now();
  if (remaining <= 0) return { stdout: '', status: null, timedOut: true };

  return new Promise((resolve) => {
    const processGroup = process.platform !== 'win32';
    const child = spawn('gh', ['api', '--paginate', endpoint, '--jq', query], {
      detached: processGroup,
      stdio: ['ignore', 'pipe', 'ignore'],
      env: { ...process.env, GH_PROMPT_DISABLED: '1' },
    });
    let stdout = '';
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (data) => {
      stdout += data;
    });
    const timer = setTimeout(() => {
      try {
        if (processGroup && child.pid) process.kill(-child.pid, 'SIGKILL');
        else child.kill('SIGKILL');
      } catch (error) {
        if (error.code !== 'ESRCH') child.kill('SIGKILL');
      }
      child.stdout.destroy();
      resolve({ stdout, status: null, timedOut: true });
    }, remaining);
    const finish = (status) => {
      clearTimeout(timer);
      resolve({ stdout, status, timedOut: false });
    };
    child.once('error', () => finish(null));
    child.once('close', finish);
  });
}

async function pullRequestClaims() {
  const deadline = performance.now() + prLookupMs;
  const pulls = await gh(
    'repos/{owner}/{repo}/pulls?state=open&per_page=100',
    '.[].number',
    deadline,
  );
  const ids = new Set(pulls.stdout.split('\n').filter((line) => /^\d+$/u.test(line)));
  const claims = [];
  let incomplete = pulls.status !== 0;
  let timedOut = pulls.timedOut;
  for (const id of ids) {
    if (timedOut) break;
    const files = await gh(
      `repos/{owner}/{repo}/pulls/${id}/files?per_page=100`,
      '.[] | select(.status != "removed") | .filename',
      deadline,
    );
    if (files.status !== 0) incomplete = true;
    timedOut = files.timedOut;
    for (const path of files.stdout.split('\n')) {
      const directory = /^specs\/([^/]+)\//u.exec(path)?.[1];
      if (directory) claims.push(directory);
    }
  }
  if (timedOut) {
    console.error('[specify] Warning: PR lookup reached its 5 s deadline. Using the claims found.');
  } else if (incomplete) {
    console.error(
      '[specify] Warning: Could not finish scanning open pull requests. Using local spec directories, origin refs and any PR claims found.',
    );
  }
  return claims;
}

function featureNumbering() {
  try {
    return JSON.parse(readFileSync('.specify/init-options.json', 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return {};
    throw error;
  }
}

async function selectFeature() {
  const explicit = process.env.SPECIFY_FEATURE_DIRECTORY;
  if (explicit)
    return { SPECIFY_FEATURE_DIRECTORY: explicit, FEATURE_NUM: basename(explicit).split('-')[0] };

  const slug =
    process.argv[2]
      ?.toLowerCase()
      .match(/[a-z0-9]+/gu)
      ?.join('-') || 'feature';
  const { feature_numbering, branch_numbering } = featureNumbering();
  const number =
    (feature_numbering ?? branch_numbering) === 'timestamp'
      ? new Date().toISOString().slice(0, 19).replaceAll(/[-:]/gu, '').replaceAll('T', '-')
      : String(
          [...localSpecs(), ...originSpecs(), ...(await pullRequestClaims())].reduce(
            (highest, name) => Math.max(highest, specNumber(name)),
            0,
          ) + 1,
        ).padStart(3, '0');
  return { SPECIFY_FEATURE_DIRECTORY: `specs/${number}-${slug}`, FEATURE_NUM: number };
}

console.log(JSON.stringify(await selectFeature()));
