#!/usr/bin/env node
// @spec:018-project-integrity-hardening#S8
// @spec:167-loader-on-component-modules#S3
import { writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import {
  CONSUMER_INSTALL_MANAGERS,
  executeConsumerContract,
  readPackedLlmsFromTarball,
  selectedBrowserEngine,
} from '../consumer-contract.mjs';
import { parseCandidateOptions } from './candidate-cli.mjs';
import { withCandidateTarballs } from './consumer-smoke.mjs';

function validatePackedConsumerReport(report, engine, hasAnimation) {
  const { installationExamples, installationRuns, packages, snippets, browser, animation } = report;
  if (
    !Array.isArray(installationExamples) ||
    installationExamples.length === 0 ||
    !Array.isArray(installationRuns) ||
    installationRuns.length !== installationExamples.length
  )
    throw new Error('incomplete packed installation evidence');
  for (const [index, run] of installationRuns.entries()) {
    if (!CONSUMER_INSTALL_MANAGERS.includes(run.manager)) {
      throw new Error(`unsupported installation manager: ${run.manager}`);
    }
    if (
      run.command !== installationExamples[index].command ||
      run.manager !== run.command.split(/\s+/u)[0] ||
      run.status !== 'passed'
    )
      throw new Error('incomplete packed installation evidence');
  }
  const expectedPackages = ['@kimen/elements', '@kimen/tokens'];
  if (
    !Array.isArray(packages) ||
    packages.length !== expectedPackages.length ||
    packages.some(
      ({ name, source, workspaceLinked }, index) =>
        name !== expectedPackages[index] || source !== 'tarball' || workspaceLinked !== false,
    )
  )
    throw new Error('incomplete packed package evidence');
  if (
    report.schemaVersion !== 1 ||
    !Array.isArray(snippets) ||
    snippets.length === 0 ||
    snippets.some(
      ({ language, status }) => !['js', 'ts'].includes(language) || status !== 'passed',
    ) ||
    browser?.engine !== engine ||
    browser.tagName !== 'ki-button' ||
    browser.executedSnippetCount !== snippets.length ||
    JSON.stringify(browser.networkPolicyScope) !==
      JSON.stringify(['http(s)-requests', 'websocket']) ||
    [
      'customElementDefined',
      'shadowButtonRendered',
      'httpRequestPolicyEnforced',
      'themeCustomPropertiesResolved',
      'themeResolved',
      'themeTokenOverrideResolved',
      'webSocketPolicyEnforced',
    ].some((field) => browser[field] !== true)
  )
    throw new Error(`incomplete packed browser evidence: ${JSON.stringify(browser)}`);
  if (
    hasAnimation &&
    (animation?.engine !== engine ||
      animation.source !== 'tarball' ||
      animation.compiled !== true ||
      animation.direct !== true ||
      animation.loader !== true)
  )
    throw new Error('missing packed Animation consumer evidence');
}

export function runPackedConsumer(
  { archivePath, expectedSha256, cacheDirectory },
  { verify, runContract = executeConsumerContract } = {},
) {
  return withCandidateTarballs(
    { archivePath, expectedSha256, verify },
    async ({ tarballs, content }) => {
      const elements = tarballs.get('@kimen/elements');
      const tokens = tarballs.get('@kimen/tokens');
      if (!elements || !tokens)
        throw new Error('packed consumer requires Elements and Tokens tarballs');
      const llms = join(content, 'packed-llms.txt');
      await writeFile(llms, readPackedLlmsFromTarball(elements));
      const report = await runContract({
        'elements-tarball': elements,
        'tokens-tarball': tokens,
        'animation-tarball': tarballs.get('@kimen/animation'),
        llms,
        'consumer-dir': join(content, 'consumer'),
        'cache-dir': cacheDirectory,
        report: join(content, 'consumer-report.json'),
      });
      validatePackedConsumerReport(
        report,
        selectedBrowserEngine(),
        tarballs.has('@kimen/animation'),
      );
      return report;
    },
  );
}

async function main() {
  const flags = new Set(['--archive', '--sha256', '--cache-dir']);
  const options = parseCandidateOptions(process.argv.slice(2), flags);
  if ([...flags].some((flag) => !options.get(flag))) {
    throw new Error(
      'usage: packed-consumer.mjs --archive <file> --sha256 <digest> --cache-dir <path>',
    );
  }
  const report = await runPackedConsumer({
    archivePath: resolve(options.get('--archive')),
    expectedSha256: options.get('--sha256'),
    cacheDirectory: resolve(options.get('--cache-dir')),
  });
  process.stdout.write(`${JSON.stringify(report)}\n`);
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  main().catch((error) => {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  });
}
