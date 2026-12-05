#!/usr/bin/env node
// @spec:018-project-integrity-hardening#S8
// @spec:167-loader-on-component-modules#S3
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

import {
  CONSUMER_CHECKS,
  CONSUMER_INSTALL_MANAGERS,
  executeConsumerContract,
  LOADER_INSTALL_COMMAND,
  selectedBrowserEngine,
} from '../consumer-contract.mjs';
import { LOADER_BUNDLERS } from '../consumer-loader-bundles.mjs';
import { parseCandidateOptions } from './candidate-cli.mjs';
import { withCandidateTarballs } from './consumer-smoke.mjs';

function matchesRecord(record, schema) {
  return (
    record !== null &&
    typeof record === 'object' &&
    Object.entries(schema).every(
      ([key, expected]) =>
        Object.hasOwn(record, key) &&
        (typeof expected === 'function'
          ? expected(record[key])
          : isDeepStrictEqual(record[key], expected)),
    )
  );
}

function requireRecords(records, schemas, check) {
  if (
    !Array.isArray(records) ||
    records.length !== schemas.length ||
    schemas.some((schema, index) => !matchesRecord(records[index], schema))
  )
    throw new Error(`incomplete packed ${check} evidence`);
}

function validatePackedConsumerReport(report, engine, hasAnimation, check) {
  const {
    installationExamples,
    installationRuns,
    packages,
    snippets,
    browser,
    animation,
    loader,
    loaderInstallation,
  } = report;
  if (report.schemaVersion !== 1) throw new Error('invalid packed consumer report version');
  requireRecords(
    packages,
    (check === 'loader' ? ['@kimen/elements'] : ['@kimen/elements', '@kimen/tokens']).map(
      (name) => ({
        name,
        source: 'tarball',
        workspaceLinked: false,
      }),
    ),
    'package',
  );

  if (check !== 'loader') {
    if (!Array.isArray(installationExamples) || installationExamples.length === 0) {
      throw new Error('incomplete packed installation evidence');
    }
    const installSchemas = installationExamples.map(({ command }) => {
      const manager = typeof command === 'string' ? command.split(/\s+/u)[0] : undefined;
      if (!CONSUMER_INSTALL_MANAGERS.includes(manager)) {
        throw new Error(`unsupported installation manager: ${manager}`);
      }
      return { command, manager, status: 'passed' };
    });
    requireRecords(installationRuns, installSchemas, 'installation');
    if (!Array.isArray(snippets) || !snippets.length)
      throw new Error('incomplete packed snippet evidence');
    requireRecords(
      snippets,
      snippets.map((_, index) => ({
        index: index + 1,
        language: (value) => ['js', 'ts'].includes(value),
        status: 'passed',
      })),
      'snippet',
    );
    if (
      !matchesRecord(browser, {
        engine,
        tagName: 'ki-button',
        executedSnippetCount: snippets.length,
        networkPolicyScope: ['http(s)-requests', 'websocket'],
        customElementDefined: true,
        shadowButtonRendered: true,
        httpRequestPolicyEnforced: true,
        themeCustomPropertiesResolved: true,
        themeResolved: true,
        themeTokenOverrideResolved: true,
        webSocketPolicyEnforced: true,
      })
    )
      throw new Error(`incomplete packed browser evidence: ${JSON.stringify(browser)}`);

    if (
      hasAnimation &&
      !matchesRecord(animation, {
        engine,
        source: 'tarball',
        compiled: true,
        direct: true,
        loader: true,
      })
    )
      throw new Error('missing packed Animation consumer evidence');
  }
  if (check !== 'quickstart') {
    if (
      !matchesRecord(loaderInstallation, {
        command: LOADER_INSTALL_COMMAND,
        manager: 'npm',
        status: 'passed',
      })
    ) {
      throw new Error('incomplete packed loader installation evidence');
    }
    requireRecords(
      loader,
      LOADER_BUNDLERS.map((bundler) => ({
        bundler,
        engine,
        componentChunkLoaded: true,
        shadowButtonRendered: true,
        hydrated: true,
        startupPageEmpty: true,
        startupImplementationRequested: false,
        blockedRequests: [],
        pageErrors: [],
      })),
      'loader',
    );
  }
}

export function runPackedConsumer(
  { archivePath, expectedSha256, cacheDirectory, check = 'all' },
  { verify, runContract = executeConsumerContract } = {},
) {
  if (!CONSUMER_CHECKS.includes(check)) throw new Error(`unknown consumer check: ${check}`);
  return withCandidateTarballs(
    { archivePath, expectedSha256, verify },
    async ({ tarballs, content }) => {
      const elements = tarballs.get('@kimen/elements');
      const tokens = tarballs.get('@kimen/tokens');
      if (!elements || (check !== 'loader' && !tokens))
        throw new Error(`packed ${check} check is missing a required tarball`);
      const report = await runContract({
        check,
        'elements-tarball': elements,
        'tokens-tarball': tokens,
        'animation-tarball': tarballs.get('@kimen/animation'),
        'consumer-dir': join(content, 'consumer'),
        'cache-dir': cacheDirectory,
        report: join(content, 'consumer-report.json'),
      });
      validatePackedConsumerReport(
        report,
        selectedBrowserEngine(),
        tarballs.has('@kimen/animation'),
        check,
      );
      return report;
    },
  );
}

async function main() {
  const required = ['--archive', '--sha256', '--cache-dir'];
  const options = parseCandidateOptions(process.argv.slice(2), new Set([...required, '--check']));
  if (required.some((flag) => !options.get(flag))) {
    throw new Error(
      'usage: packed-consumer.mjs --archive <file> --sha256 <digest> --cache-dir <path> [--check all|quickstart|loader]',
    );
  }
  const report = await runPackedConsumer({
    archivePath: resolve(options.get('--archive')),
    expectedSha256: options.get('--sha256'),
    cacheDirectory: resolve(options.get('--cache-dir')),
    check: options.get('--check'),
  });
  process.stdout.write(`${JSON.stringify(report)}\n`);
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  main().catch((error) => {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  });
}
