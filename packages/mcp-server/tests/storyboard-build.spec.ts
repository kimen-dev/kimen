// @spec:275-animation-agent-tools
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { type SceneDescriptor, sceneCatalog } from '@kimen/catalog/animation';
import { expect, it } from 'vitest';

it('S1 S2 builds examples and renderer bindings for a second opted-in scene with a JSON gallery', async () => {
  const root = await mkdtemp(join(tmpdir(), 'kimen-storyboard-build-'));
  const source = new URL('../scripts/storyboard-inputs.mjs', import.meta.url);
  const write = async (path: string, value: unknown) => {
    const file = join(root, path);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, typeof value === 'string' ? value : JSON.stringify(value));
  };
  try {
    const processDescriptor = sceneCatalog['process']?.descriptor;
    if (!processDescriptor) throw new Error('Missing Process descriptor');
    const processTiming = processDescriptor.schedule;
    if (!('profiles' in processTiming) || !processTiming.profiles[2])
      throw new Error('Missing two-item Process profile');
    const aggregate: SceneDescriptor = {
      ...processDescriptor,
      id: 'aggregate',
      family: 'quantities',
      question: 'What adds up?',
      fields: { total: { kind: 'number', required: true } },
      schedule: { profile: { duration: 2, steps: [[0, 'Combine the values.']] } },
    };
    const fixtures = [
      { descriptor: processDescriptor, tag: 'ki-scene-process', optIn: true },
      { descriptor: aggregate, tag: 'ki-scene-aggregate', optIn: true },
      {
        descriptor: { ...processDescriptor, id: 'excluded' },
        tag: 'ki-scene-excluded',
        optIn: false,
      },
    ];
    await write('generated/scene-descriptors.json', fixtures);
    for (const id of ['process', 'aggregate']) {
      const fixture = `browser-tests/fixtures/references/${id}/two-items/spec.json`;
      await write(fixture, {
        type: id,
        data:
          id === 'aggregate' ? { total: 14 } : { items: [{ label: 'First' }, { label: 'Second' }] },
      });
      await write(
        `src/components/ki-scene-${id}/gallery.ts`,
        `import spec from '../../../${fixture}'; export default { html: JSON.stringify(spec) };`,
      );
    }

    const compiled = execFileSync(
      process.execPath,
      [
        '--input-type=module',
        '--eval',
        `import { storyboardModuleSource } from ${JSON.stringify(source.href)};
         process.stdout.write(await storyboardModuleSource(new URL(${JSON.stringify(pathToFileURL(root + '/').href)})));`,
      ],
      { encoding: 'utf8' },
    );
    expect(compiled).toContain("from '../../../animation/src/scenes/aggregate.js'");
    expect(compiled).toContain("from '../../../animation/src/scenes/process.js'");
    expect(compiled).not.toContain('excluded');
    const examples = /sceneExamples:[^=]+= (.*);/u.exec(compiled)?.[1];
    expect(JSON.parse(examples ?? 'null')).toEqual({
      aggregate: { type: 'aggregate', data: { total: 14 }, say: ['Combine the values.'] },
      process: {
        type: 'process',
        data: { items: [{ label: 'First' }, { label: 'Second' }] },
        say: processTiming.profiles[2].steps.map(([, say]) => say),
      },
    });
  } finally {
    await rm(root, { force: true, recursive: true });
  }
});
