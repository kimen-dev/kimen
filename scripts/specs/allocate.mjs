import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { basename } from 'node:path';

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

function gh(endpoint, query) {
  return spawnSync('gh', ['api', '--paginate', endpoint, '--jq', query], {
    encoding: 'utf8',
    env: { ...process.env, GH_PROMPT_DISABLED: '1' },
  });
}

function pullRequestClaims() {
  const pulls = gh('repos/{owner}/{repo}/pulls?state=open&per_page=100', '.[].number');
  if (pulls.status !== 0) {
    console.error(
      '[specify] Warning: Could not check open pull requests. Using local spec directories.',
    );
    return [];
  }

  const claims = [];
  let incomplete = false;
  for (const id of pulls.stdout.split('\n').filter((line) => /^\d+$/u.test(line))) {
    const files = gh(
      `repos/{owner}/{repo}/pulls/${id}/files?per_page=100`,
      '.[] | select(.status != "removed") | .filename',
    );
    if (files.status !== 0) incomplete = true;
    else {
      for (const path of files.stdout.split('\n')) {
        const directory = /^specs\/([^/]+)\//u.exec(path)?.[1];
        if (directory) claims.push(directory);
      }
    }
  }
  if (incomplete) {
    console.error(
      '[specify] Warning: Could not read every open pull request. Using the claims found.',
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

function selectFeature() {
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
          Math.max(0, ...localSpecs().map(specNumber), ...pullRequestClaims().map(specNumber)) + 1,
        ).padStart(3, '0');
  return { SPECIFY_FEATURE_DIRECTORY: `specs/${number}-${slug}`, FEATURE_NUM: number };
}

console.log(JSON.stringify(selectFeature()));
