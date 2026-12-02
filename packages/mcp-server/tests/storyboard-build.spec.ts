// @spec:275-animation-agent-tools
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { type SceneDescriptor, sceneCatalog, validateSceneSpec } from '@kimen/catalog/animation';
import type { McpServer } from '@modelcontextprotocol/server';
import { expect, it, vi } from 'vitest';

it('S1 S2 builds and serves an example for a second opted-in scene with a JSON gallery', async () => {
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
    const sourceExamples = /sceneExamples:[^=]+= (.*);/u.exec(compiled)?.[1];
    const examples: unknown = JSON.parse(sourceExamples ?? 'null');
    const aggregateExample = {
      type: 'aggregate',
      data: { total: 14 },
      say: ['Combine the values.'],
    };
    expect(examples).toEqual({
      aggregate: aggregateExample,
      process: {
        type: 'process',
        data: { items: [{ label: 'First' }, { label: 'Second' }] },
        say: processTiming.profiles[2].steps.map(([, say]) => say),
      },
    });

    vi.doMock('@kimen/catalog/animation', () => ({
      validateSceneSpec,
      sceneCatalog: Object.fromEntries(
        fixtures
          .filter(({ optIn }) => optIn)
          .map(({ descriptor }) => [descriptor.id, { descriptor, schema: {} }]),
      ),
    }));
    vi.doMock('../src/generated/scene-tools.js', () => ({
      sceneExamples: examples,
      sceneDefinitions: {},
      storyboardThemes: {},
    }));
    vi.doMock('../src/animation/scene-fit.js', () => ({
      fitLayout: () => ({ capacities: {}, warnings: [] }),
    }));
    const { registerSceneTools } = await import('../src/scene-tools.js');
    type Handler = (args: { type?: string }) => unknown;
    const tools = new Map<string, Handler>();
    registerSceneTools({
      registerTool(name: string, _schema: unknown, handler: Handler) {
        tools.set(name, handler);
      },
    } as unknown as McpServer);
    expect(tools.get('list_scenes')?.({})).toMatchObject({
      structuredContent: {
        scenes: [
          {
            type: 'process',
            family: processDescriptor.family,
            question: processDescriptor.question,
          },
          { type: 'aggregate', family: 'quantities', question: 'What adds up?' },
        ],
      },
    });
    const { id, ...descriptor } = aggregate;
    expect(tools.get('describe_scene')?.({ type: id })).toMatchObject({
      structuredContent: { type: id, ...descriptor, rules: [], example: aggregateExample },
    });
  } finally {
    vi.doUnmock('@kimen/catalog/animation');
    vi.doUnmock('../src/animation/scene-fit.js');
    vi.doUnmock('../src/generated/scene-tools.js');
    await rm(root, { force: true, recursive: true });
  }
});
