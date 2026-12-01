import { mkdir, readFile, realpath, writeFile } from 'node:fs/promises';
import { join, relative, resolve, sep } from 'node:path';

import ts from 'typescript';

import { loadElementsPlaywright } from './lib/elements-playwright.mjs';

const origin = 'https://animation.consumer.invalid';

const example = `
const spec = JSON.stringify({
  type: 'process', data: { items: [{ label: 'Code' }, { label: 'Build' }] },
  say: ['Code is ready', 'The code gets built', 'Done'],
});
const scene = document.createElement('ki-scene-process') as InstanceType<typeof Scene>;
scene.spec = spec;
scene.autoplay = false;
document.body.append(scene);
await customElements.whenDefined('ki-scene-process');
`;

export async function testPackedAnimation({
  tarball,
  consumerDirectory,
  tokenPackageRoot,
  engine,
  run,
}) {
  const name = '@kimen/animation';
  const unpacked = join(consumerDirectory, 'node_modules', name);
  await mkdir(unpacked, { recursive: true });
  run('tar', ['-xzf', tarball, '--strip-components', '1', '-C', unpacked], {
    cwd: consumerDirectory,
  });
  const root = await realpath(unpacked);
  if (!root.startsWith(`${consumerDirectory}${sep}`))
    throw new Error('Animation escaped the fresh consumer');
  const pkg = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
  if (pkg.name !== name) throw new Error('Wrong packed Animation manifest');

  const typed = join(consumerDirectory, 'animation-consumer.mts');
  await writeFile(
    typed,
    `
    import { Stage } from '@kimen/animation';
    import { defineCustomElements, observeRoot } from '@kimen/animation/loader';
    import { KiSceneProcess as Scene, defineCustomElement } from '@kimen/animation/ki-scene-process';
    void [Stage, defineCustomElements, observeRoot];
    defineCustomElement();
    ${example}
    const result: Promise<void> = scene.goToStep(1);
    await result;
  `,
  );
  const program = ts.createProgram({
    rootNames: [typed],
    options: {
      target: ts.ScriptTarget.ESNext,
      module: ts.ModuleKind.NodeNext,
      strict: true,
      noEmit: true,
      skipLibCheck: false,
    },
  });
  const diagnostics = ts.getPreEmitDiagnostics(program);
  if (diagnostics.length) {
    throw new Error(
      diagnostics
        .map(({ messageText }) => ts.flattenDiagnosticMessageText(messageText, '\n'))
        .join('\n'),
    );
  }

  const browserType = loadElementsPlaywright()[engine];
  const browser = await browserType.launch(engine === 'chromium' ? { channel: 'chromium' } : {});
  const css = await readFile(join(tokenPackageRoot, 'dist/css/tokens.css'), 'utf8');
  try {
    for (const delivery of ['direct', 'loader']) {
      const page = await browser.newPage();
      try {
        await page.route(`${origin}/**`, async (route) => {
          const path = new URL(route.request().url()).pathname;
          if (path === '/') {
            await route.fulfill({
              contentType: 'text/html',
              body: '<!doctype html><title>Animation consumer</title>',
            });
            return;
          }
          const file = resolve(root, `.${path}`);
          if (relative(root, file).startsWith('..')) throw new Error('Unexpected packed path');
          await route.fulfill({
            contentType: 'text/javascript',
            body: await readFile(file, 'utf8'),
          });
        });
        await page.goto(origin);
        await page.addStyleTag({ content: css });
        const entry =
          delivery === 'loader' ? '/loader/index.js' : '/dist/components/ki-scene-process.js';
        await page.evaluate(async (path) => {
          const module = await import(path);
          await (module.defineCustomElements ?? module.defineCustomElement)();
          const scene = globalThis.document.createElement('ki-scene-process');
          scene.autoplay = false;
          scene.spec = JSON.stringify({
            type: 'process',
            data: { items: [{ label: 'Code' }, { label: 'Build' }] },
            say: ['Code is ready', 'The code gets built', 'Done'],
          });
          globalThis.document.body.append(scene);
        }, entry);
        await page.getByRole('img', { name: 'Process' }).waitFor();
        await page.getByRole('button', { name: 'Next step' }).click();
        await page.getByText('The code gets built', { exact: true }).waitFor();
      } finally {
        await page.close();
      }
    }
    return { engine, compiled: true, direct: true, loader: true, source: 'tarball' };
  } finally {
    await browser.close();
  }
}
