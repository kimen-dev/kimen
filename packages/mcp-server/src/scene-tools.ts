import { sceneCatalog, validateSceneSpec } from '@kimen/catalog/animation';
import type { McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only SVG storyboard input contract.
import type { SceneSpec } from '../../animation/src/contracts/scene-definition.js';
import { fitLayout } from './animation/scene-fit.js';
import { sceneExamples } from './generated/scene-tools.js';

const familyFilter = z
  .enum([
    'things-and-quantities',
    'compare-and-compose',
    'time-and-change',
    'mechanisms',
    'ideas-and-language',
    'systems-and-chance',
    'code-and-ai',
    'video-pieces',
    'things',
    'ideas',
  ])
  .optional()
  .describe(
    'Filter by family. Deprecated aliases: things → things-and-quantities, ideas → ideas-and-language.',
  );

export const SCENE_INSTRUCTIONS =
  'For an animated explanation, write the viewer’s question in one line and pick a type with list_scenes. Read describe_scene for its fields, counts and steps. Fill data with real content and write one say line per step, using the approximate text capacities as a guide. Call validate_scene, fix every error and validate again. Review fit warnings before publication. Use the scene element for playback on a page or render_storyboard for stills.';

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
      inputSchema: z.strictObject({ family: familyFilter }),
    },
    ({ family }) => {
      const canonical =
        family === 'things'
          ? 'things-and-quantities'
          : family === 'ideas'
            ? 'ideas-and-language'
            : family;
      return answer({
        scenes: Object.values(sceneCatalog)
          .filter(({ descriptor }) => canonical === undefined || descriptor.family === canonical)
          .map(({ descriptor }) => ({
            type: descriptor.id,
            family: descriptor.family,
            question: descriptor.question,
          })),
      });
    },
  );
  server.registerTool(
    'describe_scene',
    {
      description:
        'Get a scene’s fields, rules, timing, parts, an example spec and default-theme text capacity estimates based on glyph advances.',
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
      const example = sceneExamples[id] as SceneSpec<unknown>;
      return answer({
        type: id,
        ...descriptor,
        rules: descriptor.rules ?? [],
        example,
        textFit: fitLayout(example, true).capacities,
      });
    },
  );
  server.registerTool(
    'validate_scene',
    {
      description:
        'Validate a scene spec and report field errors and non-blocking, glyph-advance estimates of text that may be cut in the default theme.',
      annotations,
      inputSchema: z.strictObject({ spec: sceneArgument }),
    },
    ({ spec }) => {
      const verdict = validateSceneSpec(spec);
      const warnings = verdict.ok
        ? fitLayout((typeof spec === 'string' ? JSON.parse(spec) : spec) as SceneSpec<unknown>)
            .warnings
        : [];
      return answer({ ...verdict, warnings });
    },
  );
}
