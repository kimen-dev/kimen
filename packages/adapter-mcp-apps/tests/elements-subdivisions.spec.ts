// @vitest-environment node
// @spec:124-ki-date-picker
// @spec:234-ki-calendar
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { afterAll, beforeAll, expect, it } from 'vitest';

const elements = fileURLToPath(new URL('../../elements/', import.meta.url));
const entry = `
  import { defineCustomElement as calendar } from '@kimen/elements/ki-calendar';
  import { defineCustomElement as picker } from '@kimen/elements/ki-date-picker';
  calendar();
  picker();
`;
const exercise = `
  import assert from 'node:assert/strict';
  import { pathToFileURL } from 'node:url';
  import { Window } from 'happy-dom';
  import { setTimeout } from 'node:timers/promises';

  const window = new Window();
  for (const name of [
    'document', 'HTMLElement', 'HTMLButtonElement', 'HTMLInputElement',
    'Element', 'Node', 'Document', 'ShadowRoot', 'CustomEvent', 'Event',
    'MutationObserver', 'customElements', 'CSS',
  ]) {
    Object.defineProperty(globalThis, name, { configurable: true, value: window[name] });
  }
  globalThis.window = window;
  globalThis.requestAnimationFrame = window.requestAnimationFrame.bind(window);
  globalThis.getComputedStyle = window.getComputedStyle.bind(window);
  globalThis.cancelAnimationFrame = window.cancelAnimationFrame.bind(window);
  // Happy DOM cannot read another shadow root's focused element.
  // Browser fixtures exercise focus during the same redraw.
  HTMLElement.prototype.focus = () => {};
  HTMLElement.prototype.attachInternals = () => ({
    setFormValue() {}, setValidity() {}, form: null, validity: { valid: true },
  });
  Reflect.deleteProperty(Intl, 'Locale');

  try {
    await import(pathToFileURL(process.argv[1]));
    window.document.body.innerHTML = \`
      <ki-calendar locale="en-GB-u-rg-usca" view="week" date="2026-11-18"></ki-calendar>
      <ki-date-picker label="Departure" locale="en-GB-u-rg-usca" value="2026-11-18"></ki-date-picker>
    \`;
    const calendar = window.document.querySelector('ki-calendar');
    const picker = window.document.querySelector('ki-date-picker');
    const heading = (host) => host.shadowRoot
      ?.querySelector('[role=columnheader], th[scope=col]')?.getAttribute('aria-label');
    let open = false;
    const [failedModule, failedRetry] = process.argv.slice(2);
    const expected = failedRetry ? 'Monday' : 'Sunday';
    const interact = () => {
      const click = new window.Event('click', { bubbles: true, composed: true });
      Object.defineProperty(click, 'isTrusted', { value: true });
      calendar.dispatchEvent(click);
    };
    let retried = false;
    for (let attempt = 0; attempt < 50; attempt += 1) {
      if (failedModule && !retried && heading(calendar) === 'Monday') {
        // Keep the first URL unavailable throughout the retry.
        await assert.rejects(import(pathToFileURL(failedModule)));
        interact();
        if (failedRetry) {
          await assert.rejects(import(pathToFileURL(failedRetry)));
          interact();
        }
        retried = true;
      }
      const popup = picker.shadowRoot?.querySelector('[part=popup]');
      if (popup && !open && (!failedModule || retried)) {
        // Happy DOM does not implement the Popover API.
        popup.dispatchEvent(Object.assign(new window.Event('beforetoggle'), { newState: 'open' }));
        open = true;
      }
      if (heading(calendar) === expected && heading(picker) === expected) break;
      await setTimeout(20);
    }
    if (failedModule) assert.equal(retried, true, 'Calendar must start on the fallback week');
    assert.equal(heading(calendar), expected, 'Calendar must use the expected week');
    assert.equal(heading(picker), expected, 'Date Picker must use the expected week');
    assert.equal(picker.value, '2026-11-18');
  } finally {
    await window.happyDOM.close();
  }
`;

let directory: string;
beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), 'kimen-elements-consumer-'));
  const packed = join(directory, 'node_modules/@kimen/elements');
  await mkdir(packed, { recursive: true });
  await writeFile(join(directory, 'app.js'), entry);
  const result = execFileSync(
    'npm',
    ['pack', elements, '--json', '--ignore-scripts', '--pack-destination', directory],
    { encoding: 'utf8' },
  );
  const [{ filename }] = JSON.parse(result) as [{ filename: string }];
  execFileSync('tar', ['-xzf', join(directory, filename), '-C', packed, '--strip-components', '1']);
}, 30_000);

afterAll(async () => {
  await rm(directory, { recursive: true, force: true });
});

it.each(['esm', 'iife'] as const)(
  '124 S11 S28 / 234 S2 S11 loads exact week data from a plain esbuild %s consumer of the packed package',
  async (format) => {
    const outdir = join(directory, format);
    const result = await build({
      absWorkingDir: directory,
      entryPoints: ['app.js'],
      outdir,
      outExtension: { '.js': '.mjs' },
      bundle: true,
      format,
      splitting: format === 'esm',
      metafile: true,
    });
    const output = join(outdir, 'app.mjs');
    execFileSync(process.execPath, ['--input-type=module', '-e', exercise, output], {
      stdio: 'pipe',
    });
    if (format === 'esm') {
      const entryOutput = Object.entries(result.metafile.outputs).find(
        ([path]) => resolve(directory, path) === output,
      )?.[1];
      if (!entryOutput) throw new Error('The bundle did not emit the consumer entry');
      const chunks = ['', '-retry'].map((suffix) => {
        const name = `ki-date-picker.subdivisions${suffix}.js`;
        const chunk = Object.entries(result.metafile.outputs).find(([, output]) =>
          Object.keys(output.inputs).some((file) => file.endsWith(`/${name}`)),
        );
        if (!chunk) throw new Error(`The bundle did not emit ${name}`);
        const [path, metadata] = chunk;
        expect(metadata.imports).toEqual([]);
        expect(entryOutput.imports).toContainEqual({
          kind: 'dynamic-import',
          path,
        });
        return join(directory, path);
      });
      const [primary, retry] = chunks;
      if (!primary || !retry) throw new Error('Missing subdivision chunks');
      await rm(primary);
      execFileSync(process.execPath, ['--input-type=module', '-e', exercise, output, primary], {
        stdio: 'pipe',
      });
      await rm(retry);
      execFileSync(
        process.execPath,
        ['--input-type=module', '-e', exercise, output, primary, retry],
        { stdio: 'pipe' },
      );
    }
  },
  15_000,
);
