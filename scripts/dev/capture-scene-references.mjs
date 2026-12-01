#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { basename, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { loadElementsPlaywright } from '../lib/elements-playwright.mjs';
import { scenePaintRecords } from '../lib/scene-paint-records.mjs';

const [referenceFile, flag, scene, ...extra] = process.argv.slice(2);
if (
  !referenceFile ||
  flag !== '--scene' ||
  !/^[a-z][a-z0-9-]*$/u.test(scene ?? '') ||
  extra.length
) {
  throw new Error('Usage: capture-scene-references.mjs <reference.js> --scene <id>');
}
const root = fileURLToPath(new URL('../..', import.meta.url));
const js = resolve(referenceFile);
const css = js.slice(0, -extname(js).length) + '.css';
const sourceDigest = createHash('sha256')
  .update(await readFile(js))
  .update(await readFile(css))
  .digest('hex');
const caseRoot = join(root, 'packages/animation/browser-tests/fixtures/references', scene);
const cases = (await readdir(caseRoot, { withFileTypes: true }))
  .filter((entry) => entry.isDirectory())
  .map(({ name }) => name)
  .sort();
if (!cases.length) throw new Error(`No authored reference cases for ${scene}`);

const { chromium } = loadElementsPlaywright();
const browser = await chromium.launch({ channel: 'chromium', headless: true });
try {
  for (const name of cases) {
    const directory = join(caseRoot, name);
    const spec = JSON.parse(await readFile(join(directory, 'spec.json'), 'utf8'));
    const profile = JSON.parse(await readFile(join(directory, 'profile.json'), 'utf8'));
    if (spec.type !== scene || !profile.times?.length || !profile.requiredParts?.length) {
      throw new Error(`Invalid authored fixture profile for ${scene}/${name}`);
    }
    if (basename(profile.bodyFontFile) !== profile.bodyFontFile)
      throw new Error('Invalid font file');
    const font = await readFile(join(root, 'packages/tokens/fonts', profile.bodyFontFile));
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
      locale: profile.locale,
      colorScheme: 'light',
    });
    try {
      await page.route('**/*', (route) => route.abort());
      await page.setContent('<!doctype html><meta charset="utf-8"><div id="capture"></div>');
      await page.addStyleTag({ path: join(root, 'packages/tokens/dist/css/tokens.css') });
      await page.addStyleTag({ path: css });
      await page.addStyleTag({
        content: `
        @font-face { font-family: "${profile.bodyFont}"; src: url(data:font/woff2;base64,${font.toString('base64')}); font-weight: 100 900; }
        #capture { --ki-scene-font-body: "${profile.bodyFont}"; }
      `,
      });
      await page.addScriptTag({ path: js });
      await page.addScriptTag({
        content: `window.capturePaintRecords = ${scenePaintRecords.toString()};`,
      });
      const frames = await page.evaluate(
        async ({ spec, profile }) => {
          await globalThis.document.fonts.load(`600 16px "${profile.bodyFont}"`);
          await globalThis.document.fonts.ready;
          const host = globalThis.document.querySelector('#capture');
          if (!globalThis.KimenAnimation?.storyboard(host, { ...spec, locale: profile.locale })) {
            throw new Error('Reference storyboard rejected the authored data');
          }
          const stages = [...host.querySelectorAll('svg[role="img"]')];
          if (stages.length !== profile.times.length)
            throw new Error('Incomplete reference storyboard');
          return stages.map((svg, index) => {
            if (profile.railRole === 'connector') {
              const rail = svg.querySelector('path[data-ks="rail"]');
              if (!rail) throw new Error(`Missing reference rail at step ${index}`);
              rail.style.setProperty('stroke', 'var(--ks-connector)', 'important');
              const probe = globalThis.document.createElementNS(svg.namespaceURI, 'path');
              probe.style.setProperty('stroke', 'var(--ks-connector)', 'important');
              rail.parentNode.append(probe);
              const expected = globalThis.getComputedStyle(probe).stroke;
              probe.remove();
              const computed = globalThis.getComputedStyle(rail).stroke;
              if (expected === 'none' || computed !== expected) {
                throw new Error(
                  `Reference rail at step ${index} painted ${computed}, expected ${expected}`,
                );
              }
            }
            const paint = globalThis.capturePaintRecords(svg, 'data-ks');
            if (
              !svg.getAttribute('viewBox') ||
              profile.requiredParts.some((part) => !paint.some((record) => record.part === part))
            ) {
              throw new Error(`Empty or incomplete SVG at step ${index}`);
            }
            return { svg: svg.outerHTML, paint };
          });
        },
        { spec, profile },
      );
      const output = join(directory, 'captured');
      await mkdir(output, { recursive: true });
      for (const [index, frame] of frames.entries()) {
        const stem = `step-${String(index).padStart(2, '0')}`;
        await writeFile(join(output, `${stem}.svg`), `${frame.svg}\n`);
        await writeFile(join(output, `${stem}.json`), `${JSON.stringify(frame.paint, null, 2)}\n`);
      }
      await writeFile(
        join(output, 'manifest.json'),
        `${JSON.stringify(
          {
            engine: 'chromium',
            browserVersion: browser.version(),
            sourceDigest,
          },
          null,
          2,
        )}\n`,
      );
      console.log(`Captured ${frames.length} frames for ${scene}/${name}`);
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}
