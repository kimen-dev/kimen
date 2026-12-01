import { sceneCatalog, validateSceneSpec } from '@kimen/catalog/animation';
import type { McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Bundle the dependency-free Animation engine and its Node SVG writer into the server.
import type { SceneSpec } from '../../animation/src/contracts/scene-definition.js';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Bundle the existing Animation implementation without a runtime package dependency.
import { renderSvgStoryboard } from '../../animation/src/storyboard/render.js';
import { sceneDefinitions, sceneExamples, storyboardThemes } from './generated/scene-tools.js';

export const SCENE_INSTRUCTIONS =
  'For an animated explanation, write the viewer’s question in one line and pick a type with list_scenes. Read describe_scene for its fields, counts and steps. Fill data with real content and write one say line per step, keeping the example’s text lengths in mind. Call validate_scene, fix every error and validate again. Use the scene element for playback on a page or render_storyboard for stills.';

const sceneArgument = z
  .unknown()
  .refine((value) => value !== undefined, 'Supply a scene spec.')
  .describe('Scene spec { type, data, say }, as a JSON object or serialized JSON.');

function answer(body: Record<string, unknown>, message = JSON.stringify(body), isError = false) {
  return {
    structuredContent: body,
    content: [{ type: 'text' as const, text: message }],
    ...(isError ? { isError } : {}),
  };
}

export function registerSceneTools(server: McpServer): void {
  const annotations = {
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
    readOnlyHint: true,
  };
  server.registerTool(
    'list_scenes',
    {
      description: 'List scene types by family and the viewer question each answers.',
      annotations,
      inputSchema: z.strictObject({}),
    },
    () =>
      answer({
        scenes: Object.values(sceneCatalog).map(({ descriptor }) => ({
          type: descriptor.id,
          family: descriptor.family,
          question: descriptor.question,
        })),
      }),
  );
  server.registerTool(
    'describe_scene',
    {
      description: 'Get a scene’s fields, rules, timing profiles, parts and example spec.',
      annotations,
      inputSchema: z.strictObject({ type: z.string().min(1).max(128) }),
    },
    ({ type }) => {
      const entry = Object.hasOwn(sceneCatalog, type) ? sceneCatalog[type] : undefined;
      if (!entry) {
        const message = `Unknown scene type ${JSON.stringify(type)}. Call list_scenes.`;
        return answer({ ok: false, errors: [message] }, message, true);
      }
      const { id, ...descriptor } = entry.descriptor;
      return answer({
        type: id,
        ...descriptor,
        rules: descriptor.rules ?? [],
        example: sceneExamples[id],
      });
    },
  );
  server.registerTool(
    'validate_scene',
    {
      description: 'Validate a scene spec and report field errors before rendering.',
      annotations,
      inputSchema: z.strictObject({ spec: sceneArgument }),
    },
    ({ spec }) => answer(validateSceneSpec(spec)),
  );
  server.registerTool(
    'render_storyboard',
    {
      description: 'Render one standalone SVG at the end of each scene step, with its narration.',
      annotations,
      inputSchema: z.strictObject({
        spec: sceneArgument,
        format: z.enum(['svg', 'png']),
        theme: z.enum(['onmars', 'material3']).default('onmars'),
        scheme: z.enum(['light', 'dark']).default('light'),
      }),
    },
    ({ spec, format, theme, scheme }) => {
      const result = validateSceneSpec(spec);
      if (!result.ok) return answer(result, JSON.stringify(result), true);
      if (format === 'png') {
        const message = 'PNG needs the headless renderer. Use format "svg" for standalone stills.';
        return answer({ ok: false, errors: [message] }, message, true);
      }
      // The catalog has already checked the complete JSON spec for this type.
      const input = (typeof spec === 'string' ? JSON.parse(spec) : spec) as SceneSpec<unknown>;
      const definition = sceneDefinitions[input.type];
      if (!definition) throw new Error(`Missing storyboard definition for "${input.type}".`);
      const { frames, diagnostics } = renderSvgStoryboard(
        definition,
        input,
        storyboardThemes[theme][scheme],
      );
      return answer({
        ok: true,
        errors: [],
        frames,
        ...(diagnostics.length ? { diagnostics } : {}),
      });
    },
  );
}
