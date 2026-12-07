#!/usr/bin/env node
// @spec:018-project-integrity-hardening#S13
// Release validation runs its gates in parallel jobs: validate-core runs
// gates-core.sh, and each browser job runs one shard of gates-browser.sh in
// one engine. Each job records its own current-run evidence. The capability
// binding (check-capabilities.mjs) reads the record gates-suite.sh writes,
// where `test-browser` is green when the complete browser gate exited 0. This
// composes that record from the jobs' evidence: the core rows as they are,
// every shard's rows, and `test-browser` green only when every release engine
// reports every one of its shards with every row green. A missing, repeated,
// mismatched or non-green shard stops the binding.
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { discoverMandatoryEvidenceIds } from '../gates/check-capabilities.mjs';

// The engines the release browser matrix runs (spec 018 S6).
export const RELEASE_BROWSER_ENGINES = Object.freeze(['chromium', 'firefox', 'webkit']);
export const RELEASE_BROWSER_SHARD_COUNT = 10;

// The evidence ID gates-suite.sh gives the complete browser gate.
export const BROWSER_GATE_EVIDENCE_ID = 'test-browser';
const requiredCore = [
  ...(await discoverMandatoryEvidenceIds()).filter(
    (id) => !['core', BROWSER_GATE_EVIDENCE_ID].includes(id),
  ),
  'release-node-consumer',
];

// gates-browser.sh names the elements suite of a sharded run this way.
const SHARD_ID = /^test-browser:([a-z]+):([1-9][0-9]*)\/([1-9][0-9]*)$/u;
const VISUAL_SCOPES = ['elements', 'animation'];

function visualEvidence(rows, label, last) {
  const plans = new Map();
  const specs = [];
  for (const scope of VISUAL_SCOPES) {
    const prefix = `release-visual-plan:${scope}:`;
    const planned = rows.filter(({ id }) => id.startsWith(prefix));
    if (planned.length !== 1 || !/^[1-9][0-9]*$/u.test(planned[0].id.slice(prefix.length))) {
      fail(`${label} ${scope} visual comparison plan was not run or is invalid`);
    }
    plans.set(scope, Number(planned[0].id.slice(prefix.length)));
  }
  for (const { id } of rows.filter(({ id }) => id.startsWith('release-visual-spec:'))) {
    const match = /^release-visual-spec:(elements|animation)\/([^:]+):([1-9][0-9]*)$/u.exec(id);
    if (!match) fail(`${label} has an invalid visual comparison record ${id}`);
    const [, scope, path, count] = match;
    if (!last && scope === 'animation')
      fail(`${label} records Animation visuals outside the final shard`);
    specs.push({ scope, path, count: Number(count) });
  }
  return { plans, specs };
}

function fail(message) {
  throw new Error(`compose-gate-evidence: ${message}`);
}

function parseRows(source, label) {
  const rows = [];
  for (const [index, line] of source.split('\n').entries()) {
    if (line === '') continue;
    const fields = line.split('\t');
    if (fields.length !== 3 || fields.some((field) => field === '')) {
      fail(`${label} has a malformed row at line ${String(index + 1)}`);
    }
    const [origin, id, status] = fields;
    rows.push({ id, line, origin, status });
  }
  if (rows.length === 0) fail(`${label} is empty`);
  return rows;
}

function requireExecution(rows, id, label) {
  const prefix = `executed:${id}:`;
  const results = rows.filter((row) => row.id.startsWith(prefix));
  if (results.length !== 1 || !/^[1-9][0-9]*$/u.test(results[0].id.slice(prefix.length))) {
    fail(`${label} must record passing execution evidence for ${id}`);
  }
}

function browserShard(rows, label) {
  const shardRows = rows.filter(({ id }) => SHARD_ID.test(id));
  if (shardRows.length !== 1) {
    fail(`${label} must record exactly one browser shard, found ${String(shardRows.length)}`);
  }
  const [, engine, index, count] = SHARD_ID.exec(shardRows[0].id);
  if (!RELEASE_BROWSER_ENGINES.includes(engine)) {
    fail(`${label} records ${engine}, which is not a release browser engine`);
  }
  if (Number(index) > Number(count)) {
    fail(`${label} records shard ${index}/${count}, outside its count`);
  }
  const foreign = rows.find(({ origin }) => origin !== 'browser');
  if (foreign) fail(`${label} has a ${foreign.origin} row; it must come from the browser gate`);
  const notGreen = rows.find(({ status }) => status !== 'green');
  if (notGreen) fail(`${label} records ${notGreen.id} as ${notGreen.status}, not green`);
  if (rows.filter(({ id }) => id === `browser-executable:${engine}`).length !== 1) {
    fail(`${label} does not record the ${engine} executable it ran`);
  }
  if (rows.filter(({ id }) => id === 'config-typecheck').length !== 1) {
    fail(`${label} configuration typecheck was not run or is duplicated`);
  }
  const visualRows = rows.filter(({ id }) => id.startsWith('release-visuals:'));
  if (visualRows.length !== 1 || visualRows[0].id !== `release-visuals:${engine}`) {
    fail(`${label} must record release-visuals:${engine}`);
  }
  const animationRows = rows.filter(({ id }) => id.startsWith('test-browser-animation:'));
  const last = Number(index) === Number(count);
  if (
    last &&
    (animationRows.length !== 1 || animationRows[0].id !== `test-browser-animation:${engine}`)
  ) {
    fail(`${label} must record one Animation suite for ${engine}`);
  }
  if (!last && animationRows.length > 0) fail(`${label} records Animation outside the final shard`);
  const ssrRows = rows.filter(({ id }) => id.startsWith('test-browser-ssr:'));
  if (last && (ssrRows.length !== 1 || ssrRows[0].id !== `test-browser-ssr:${engine}`)) {
    fail(`${label} must record one Elements SSR suite for ${engine}`);
  }
  if (!last && ssrRows.length > 0) fail(`${label} records Elements SSR outside the final shard`);
  const nextRows = rows.filter(({ id }) => id.startsWith('test-next-browser:'));
  const nextShard = Number(index) === Number(count) - 1;
  if (nextShard && (nextRows.length !== 1 || nextRows[0].id !== `test-next-browser:${engine}`)) {
    fail(`${label} must record one Next SSR suite for ${engine}`);
  }
  if (!nextShard && nextRows.length > 0)
    fail(`${label} records Next SSR outside the penultimate shard`);
  const mcpRows = rows.filter(({ id }) => id.startsWith('test-browser-mcp-server:'));
  if (last && engine === 'chromium') {
    if (mcpRows.length !== 1 || mcpRows[0].id !== 'test-browser-mcp-server:chromium')
      fail(`${label} must record one MCP server suite for Chromium`);
  } else if (mcpRows.length > 0) {
    fail(`${label} records the MCP server suite outside the final Chromium shard`);
  }
  const consumerRows = rows.filter(({ id }) => id === 'consumer-contract-browser');
  if (last && engine === 'chromium') {
    if (consumerRows.length !== 1)
      fail(`${label} must record exactly one Chromium consumer fixture suite`);
  } else if (consumerRows.length > 0) {
    fail(`${label} records consumer fixtures outside the final Chromium shard`);
  }
  for (const suite of ['wrapper:react', 'wrapper:vue', 'catalog', 'adapter-mcp-apps']) {
    const entries = rows.filter(({ id }) => id.startsWith(`test-browser-${suite}:`));
    if (engine === 'chromium' && last) {
      if (entries.length !== 1 || entries[0].id !== `test-browser-${suite}:chromium`) {
        fail(`${label} ${suite} suite was not run or is duplicated`);
      }
    } else if (entries.length) {
      fail(`${label} records ${suite} outside the final Chromium shard`);
    }
  }
  if (rows.some(({ id }) => id.startsWith('packed-consumer:'))) {
    fail(`${label} embeds a packed consumer row in ordinary shard evidence`);
  }
  for (const { id } of rows) {
    if (
      id.startsWith('test-browser:') ||
      id.startsWith('test-browser-') ||
      id === 'consumer-contract-browser'
    ) {
      requireExecution(rows, id, label);
    }
  }
  return {
    count: Number(count),
    engine,
    index: Number(index),
    ...visualEvidence(rows, label, last),
  };
}

// core: the validate-core evidence text. browser: one { label, source } per
// browser job. Returns the composed current-run evidence text.
export function composeReleaseGateEvidence({ core, browser }) {
  const coreRows = parseRows(core, 'core evidence');
  const candidates = coreRows.filter(({ id }) => id.startsWith('release-candidate:'));
  const candidate = candidates[0];
  const digest = /^release-candidate:([0-9a-f]{64})$/u.exec(candidate?.id)?.[1];
  if (
    candidates.length !== 1 ||
    candidate.origin !== 'core' ||
    candidate.status !== 'green' ||
    !digest
  ) {
    fail('core evidence must record exactly one green candidate digest');
  }
  if (!Array.isArray(browser) || browser.length === 0) fail('no browser evidence was given');
  const shards = new Map(RELEASE_BROWSER_ENGINES.map((engine) => [engine, new Map()]));
  const browserRows = [];
  const packed = new Set();
  for (const { label, source } of browser) {
    const rows = parseRows(source, label);
    if (rows[0].origin === 'packed-browser') {
      const match = /^packed-consumer:([a-z]+)(?::(.*))?$/u.exec(rows[0].id);
      const engine = match?.[1];
      if (
        rows.length !== 1 ||
        !RELEASE_BROWSER_ENGINES.includes(engine) ||
        rows[0].status !== 'green'
      ) {
        fail(`${label} must record exactly one green packed consumer result`);
      }
      if (match[2] !== digest) fail(`${label} does not match the candidate digest ${digest}`);
      if (packed.has(engine)) fail(`${engine} packed consumer is recorded twice`);
      packed.add(engine);
      browserRows.push(rows[0]);
      continue;
    }
    const shard = browserShard(rows, label);
    const { engine, index } = shard;
    const engineShards = shards.get(engine);
    if (engineShards.has(index)) fail(`${engine} shard ${String(index)} is recorded twice`);
    engineShards.set(index, shard);
    browserRows.push(...rows);
  }
  const visualCounts = [];
  for (const [engine, engineShards] of shards) {
    if (engineShards.size === 0) fail(`no browser evidence for ${engine}`);
    const counts = new Set([...engineShards.values()].map(({ count }) => count));
    if (counts.size !== 1) fail(`${engine} shards disagree on how many shards there are`);
    const [count] = counts;
    if (count !== RELEASE_BROWSER_SHARD_COUNT) {
      fail(`${engine} expected ${RELEASE_BROWSER_SHARD_COUNT} shards, got ${count}`);
    }
    for (let index = 1; index <= count; index += 1) {
      if (!engineShards.has(index)) {
        fail(`${engine} shard ${String(index)}/${String(count)} has no evidence`);
      }
    }
    for (const scope of VISUAL_SCOPES) {
      const expected = new Set([...engineShards.values()].map(({ plans }) => plans.get(scope)));
      if (expected.size !== 1)
        fail(`${engine} shards disagree on the ${scope} visual comparison plan`);
      const [total] = expected;
      const seen = new Set();
      let compared = 0;
      for (const { specs } of engineShards.values()) {
        for (const { scope: owner, path, count: comparisons } of specs) {
          if (owner !== scope) continue;
          if (seen.has(path)) fail(`${engine} ${scope} visual comparisons repeated for ${path}`);
          seen.add(path);
          compared += comparisons;
        }
      }
      if (compared !== total) {
        fail(
          `${engine} ${scope} recorded ${String(compared)}/${String(total)} visual comparisons; the plan was not fully run`,
        );
      }
      visualCounts.push(
        `release\tvisual-comparisons:${engine}:${scope}:${String(compared)}/${String(total)}\tgreen`,
      );
    }
  }
  for (const engine of RELEASE_BROWSER_ENGINES) {
    if (!packed.has(engine)) fail(`no packed consumer evidence for ${engine}`);
  }
  for (const id of requiredCore) {
    const records = coreRows.filter((row) => row.id === id);
    if (records.length !== 1 || records[0].origin !== 'core' || records[0].status !== 'green') {
      fail(`${id} must record exactly one green core row`);
    }
  }
  const lines = [...coreRows, ...browserRows].map(({ line }) => line);
  lines.push(...visualCounts);
  lines.push(['release', BROWSER_GATE_EVIDENCE_ID, 'green'].join('\t'));
  return `${lines.join('\n')}\n`;
}

export function parseComposeArguments(arguments_) {
  const options = { browser: [], core: null, output: null };
  for (let index = 0; index < arguments_.length; index += 1) {
    const argument = arguments_[index];
    if (argument === '--core' || argument === '--output') {
      const value = arguments_[index + 1];
      const key = argument.slice(2);
      if (!value || options[key] !== null) fail(`${argument} needs one path`);
      options[key] = resolve(value);
      index += 1;
    } else if (argument.startsWith('--')) {
      fail(`unknown argument ${argument}`);
    } else {
      options.browser.push(resolve(argument));
    }
  }
  if (options.core === null || options.output === null || options.browser.length === 0) {
    fail('usage: compose-gate-evidence.mjs --core <file> --output <file> <browser evidence>...');
  }
  return options;
}

export async function runComposeCli({
  arguments_ = process.argv.slice(2),
  stdout = process.stdout,
} = {}) {
  const options = parseComposeArguments(arguments_);
  const [core, ...browserSources] = await Promise.all(
    [options.core, ...options.browser].map((path) => readFile(path, 'utf8')),
  );
  const evidence = composeReleaseGateEvidence({
    browser: options.browser.map((label, index) => ({ label, source: browserSources[index] })),
    core,
  });
  await writeFile(options.output, evidence, 'utf8');
  stdout.write(
    `release gate evidence: ${RELEASE_BROWSER_ENGINES.join(', ')} browser shards and packed consumers verified; ${BROWSER_GATE_EVIDENCE_ID} green\n`,
  );
  return evidence;
}

const invokedPath = process.argv[1] ? pathToFileURL(resolve(process.argv[1])).href : null;
if (invokedPath === import.meta.url) {
  runComposeCli().catch((error) => {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  });
}
