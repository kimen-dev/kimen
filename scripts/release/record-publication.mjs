#!/usr/bin/env node
import { fileURLToPath } from 'node:url';

/** Record the immutable candidate SHA after the publisher has completed. */
export async function recordPublication(
  { repository, tag, sourceSha, token },
  request = globalThis.fetch,
) {
  if (
    !/^[\w.-]+\/[\w.-]+$/u.test(repository ?? '') ||
    !/^v\d+\.\d+\.\d+$/u.test(tag ?? '') ||
    !/^[a-f\d]{40}$/u.test(sourceSha ?? '') ||
    !token
  ) {
    throw new Error('Publication marker requires a repository, stable tag, verified SHA and token');
  }
  const endpoint = `https://api.github.com/repos/${repository}/git`;
  const ref = `refs/tags/published/${tag}`;
  const headers = {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
  const created = await request(`${endpoint}/refs`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ ref, sha: sourceSha }),
  });
  if (created.status === 201) return ref;
  if (created.status === 409 || created.status === 422) {
    const existing = await request(`${endpoint}/ref/tags/published/${tag}`, { headers });
    if (existing.ok) {
      const marker = await existing.json();
      if (
        marker.ref === ref &&
        marker.object?.type === 'commit' &&
        marker.object.sha === sourceSha
      ) {
        return ref;
      }
    }
  }
  throw new Error(`Could not record ${ref}: GitHub returned HTTP ${created.status}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const ref = await recordPublication({
    repository: process.env.GITHUB_REPOSITORY,
    tag: process.env.GITHUB_REF_NAME,
    sourceSha: process.env.CANDIDATE_SOURCE_SHA,
    token: process.env.GITHUB_TOKEN,
  });
  process.stdout.write(`Confirmed publication at ${ref}\n`);
}
