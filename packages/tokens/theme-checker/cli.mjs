#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';

import { checkTheme } from './check-theme.mjs';

const usage = [
  'Usage: kimen-tokens build-theme <config.json>',
  '       kimen-tokens check-theme [--theme onmars | --contrast] [--json] <file.css…>',
].join('\n');

async function main([command, ...args]) {
  if (command === '--help') {
    console.log(usage);
    return;
  }
  const { positionals, values } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      json: { type: 'boolean' },
      help: { type: 'boolean' },
      theme: { type: 'string' },
      contrast: { type: 'boolean' },
    },
  });
  if (['check-theme', 'build-theme'].includes(command) && values.help) {
    console.log(usage);
    return;
  }
  if (command === 'build-theme') {
    if (positionals.length !== 1 || Object.keys(values).length) throw new Error(usage);
    const { buildTheme } = await import('./build-theme.mjs');
    await buildTheme(positionals[0]);
    return;
  }
  if (command !== 'check-theme' || positionals.length === 0) throw new Error(usage);

  if (values.theme !== undefined && (values.theme !== 'onmars' || values.contrast)) {
    throw new Error(usage);
  }
  const contrast = values.contrast
    ? (await import('./consumer-stylesheet.mjs')).checkConsumerStylesheet
    : undefined;

  const findings = [];
  for (const file of positionals) {
    const css = await readFile(file, 'utf8').catch(() => undefined);
    if (css === undefined) {
      findings.push({
        code: 'unreadable-file',
        severity: 'error',
        file,
        line: 1,
        column: 1,
        fix: 'Provide a readable CSS file.',
      });
    } else {
      try {
        findings.push(
          ...(contrast ? contrast(css, file) : checkTheme(css, { file, theme: values.theme })),
        );
      } catch (error) {
        findings.push({
          code: 'theme-stylesheet',
          severity: 'error',
          file,
          line: 1,
          column: 1,
          fix: error.message,
        });
      }
    }
  }
  if (values.json) console.log(JSON.stringify(findings));
  else {
    for (const { file, line, column, severity, code, token, fix } of findings) {
      console.log(
        `${file}:${line}:${column} ${severity} ${code}${token ? ` ${token}` : ''} — ${fix}`,
      );
    }
  }
  process.exitCode = findings.some(({ severity }) => severity === 'error') ? 1 : 0;
}

try {
  await main(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
