import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

import { type ExportOptions, prepareExport } from './animation/input.js';
import type { AnimationRequest } from './animation/job.js';
import { renderSvgStoryboard } from './animation/svg-storyboard.js';
import { validateSceneSpec } from '@kimen/catalog/animation';

function toolResult(body: Record<string, unknown>, isError = false, text = JSON.stringify(body)) {
  return {
    structuredContent: body,
    content: [{ type: 'text' as const, text }],
    ...(isError ? { isError } : {}),
  };
}

// Standalone storyboard specs share the discovery validator's error paths and byte limit.
function validateStoryboardSpec(spec: unknown) {
  let payload: unknown = spec;
  if (typeof spec === 'string' && spec.length <= 262_144) {
    try {
      payload = JSON.parse(spec) as unknown;
    } catch {
      return validateSceneSpec(spec);
    }
  }
  if (
    typeof payload === 'object' &&
    payload !== null &&
    (Object.hasOwn(payload, 'scenes') || Object.hasOwn(payload, 'locale'))
  )
    return undefined;
  return validateSceneSpec(spec);
}

function svgStoryboard(options: ExportOptions) {
  try {
    const prepared = prepareExport({
      ...options,
      size: options.size ?? { width: 640, height: 360 },
    });
    return toolResult(renderSvgStoryboard(prepared));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return toolResult({ ok: false, errors: [message] }, true, message);
  }
}

const frameSchema = z.strictObject({
  aspect: z.literal('16:9').optional(),
  fps: z
    .union([z.literal(24), z.literal(25), z.literal(30), z.literal(50), z.literal(60)])
    .optional(),
});

const exportFields = {
  spec: z.unknown().describe('A Kimen scene with type, data and say, or an explainer with scenes.'),
  frame: frameSchema.optional(),
  size: z.strictObject({ width: z.number().int(), height: z.number().int() }).optional(),
  theme: z.enum(['onmars', 'material3']).optional(),
  scheme: z.enum(['light', 'dark']).optional(),
  outputDir: z.string().min(1).max(4096).optional(),
};

async function run(request: AnimationRequest, signal: AbortSignal) {
  try {
    const { runAnimationJob } = await import('./animation/job.js');
    const result = await runAnimationJob(request, signal);
    return {
      content: [{ type: 'text' as const, text: JSON.stringify(result) }],
      structuredContent: result,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const report = { ok: false, errors: [message] };
    return {
      content: [{ type: 'text' as const, text: message }],
      structuredContent: report,
      isError: true,
    };
  }
}

export function registerAnimationTools(server: McpServer): void {
  const exportHints = { destructiveHint: false, openWorldHint: false, readOnlyHint: false };
  server.registerTool(
    'render_video',
    {
      description:
        'Export a Kimen scene or explainer to WebM, optional H.264 MP4 and SRT. Returns local file paths. Requires playwright-core and installed Chromium or Chrome.',
      inputSchema: z.strictObject(exportFields),
      annotations: exportHints,
    },
    (options, { mcpReq }) => run({ kind: 'video', options }, mcpReq.signal),
  );
  server.registerTool(
    'render_storyboard',
    {
      description:
        'Render each Kimen scene step end with its narration. SVG is the default. PNG returns local file paths and requires playwright-core and installed Chromium or Chrome.',
      inputSchema: z.strictObject({
        ...exportFields,
        format: z.enum(['svg', 'png']).default('svg'),
      }),
      annotations: exportHints,
    },
    ({ format, ...options }, { mcpReq }) => {
      const validation = validateStoryboardSpec(options.spec);
      if (validation && !validation.ok) return toolResult(validation, true);
      if (format === 'svg') return svgStoryboard(options);
      return run({ kind: 'storyboard', options }, mcpReq.signal);
    },
  );
  server.registerTool(
    'validate_custom_scene',
    {
      description:
        'Check the JavaScript source of one namespaced defineScene module inside offline Chromium. Returns ok and errors. Requires playwright-core and installed Chromium or Chrome.',
      inputSchema: z.strictObject({ source: z.string().min(1).max(65_536) }),
      annotations: { openWorldHint: false, readOnlyHint: true },
    },
    ({ source }, { mcpReq }) => run({ kind: 'custom', source }, mcpReq.signal),
  );
}
