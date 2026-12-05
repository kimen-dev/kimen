// @vitest-environment node
// @spec:124-ki-date-picker
// @spec:234-ki-calendar
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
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
    for (let attempt = 0; attempt < 50; attempt += 1) {
      const popup = picker.shadowRoot?.querySelector('[part=popup]');
      if (popup && !open) {
        // Happy DOM does not implement the Popover API.
        popup.dispatchEvent(Object.assign(new window.Event('beforetoggle'), { newState: 'open' }));
        open = true;
      }
      if (heading(calendar) === 'Sunday' && heading(picker) === 'Sunday') break;
      await setTimeout(20);
    }
    assert.equal(heading(calendar), 'Sunday', 'Calendar must resolve the US subdivision');
    assert.equal(heading(picker), 'Sunday', 'Date Picker must resolve the US subdivision');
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
  '124 S11 / 234 S2 loads exact week data from a plain esbuild %s consumer of the packed package',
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
      const tableChunk = Object.entries(result.metafile.outputs).find(([, chunk]) =>
        Object.keys(chunk.inputs).some((file) => file.endsWith('/ki-date-picker.subdivisions.js')),
      )?.[0];
      expect(result.metafile.outputs['esm/app.mjs']?.imports).toContainEqual({
        kind: 'dynamic-import',
        path: tableChunk,
      });
    }
  },
);
