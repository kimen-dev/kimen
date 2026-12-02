import type { SceneField, SceneSpec } from '../contracts/scene-definition.js';
import {
  sceneTextFit,
  type SceneTextCapacity,
  type SceneTextFitWarning,
  type FittedSceneText,
} from './text-fit-report.js';
import { fitText } from '../engine/metrics.js';
import type { TextLayout } from '../engine/text-layout.js';
import type { SceneDefinition } from '../engine/stage.js';
import { stepEnd } from '../player/player-clock.js';
import { createStoryboardStage } from './render.js';

function exampleFields(field: SceneField, value: unknown): unknown {
  if (field.kind === 'list' && Array.isArray(value))
    return value.map((item: unknown) => exampleFields(field.item, item));
  if (field.kind === 'object' && typeof value === 'object' && value !== null) {
    return Object.fromEntries(
      Object.entries(field.fields).flatMap(([key, child]) => {
        const input = Object.getOwnPropertyDescriptor(value, key)?.value as unknown;
        const example = exampleFields(child, input);
        return example === undefined ? [] : [[key, example]];
      }),
    );
  }
  // An optional text slot can be absent or empty in an example. Fill it
  // only for describing capacity, using the same Stage options as playback.
  if (field.kind === 'text' && !field.enum && !field.pattern && !field.template) {
    if (value === undefined || value === '') return 'Example';
  }
  return value;
}

const sample = 'Hamburgefontsiv 0123456789';

function estimateCapacity(layout: TextLayout, locale: string): SceneTextCapacity {
  const { width, height, maxLines, measure, bounded } = layout;
  if (bounded) {
    const [line = ''] = fitText('n'.repeat(60), width, height, 1, locale, measure);
    return { estimated: true, width, lines: 1, approximateGraphemes: line.length };
  }
  const metrics = measure(sample);
  const lines = Math.max(0, Math.min(maxLines, Math.floor(height / metrics.lineHeight)));
  const approximateGraphemes =
    metrics.width > 0
      ? lines * Math.max(0, Math.floor((width * sample.length) / metrics.width))
      : 0;
  return { estimated: true, width, lines, approximateGraphemes };
}

function omittedText(text: string, lines: readonly string[]): string {
  let remaining = text.trim();
  const omitted: string[] = [];
  for (const line of lines) {
    const visible = line.trim();
    if (remaining.startsWith(visible)) {
      remaining = remaining.slice(visible.length).trimStart();
      continue;
    }
    const prefix = visible.endsWith('…') ? visible.slice(0, -1) : visible;
    if (remaining.startsWith(prefix)) {
      remaining = remaining.slice(prefix.length).trimStart();
      continue;
    }
    // A fitted numeric label can retain an affix or number after an ellipsis.
    for (const fragment of visible.split('…')) {
      const match = fragment ? remaining.indexOf(fragment) : -1;
      if (match < 0) continue;
      if (match > 0) omitted.push(remaining.slice(0, match).trim());
      remaining = remaining.slice(match + fragment.length).trimStart();
    }
  }
  return [...omitted, remaining].filter(Boolean).join(' / ');
}

/** Inspect the same authored SVG slots used by the storyboard renderer. */
export function inspectSceneTextFit(
  definition: SceneDefinition<unknown>,
  spec: SceneSpec<unknown>,
  theme: Readonly<Record<string, string>>,
  includeAll = false,
  locale = 'en',
): { warnings: SceneTextFitWarning[]; capacities: Record<string, SceneTextCapacity> } {
  const data = includeAll
    ? exampleFields({ kind: 'object', fields: definition.descriptor.fields }, spec.data)
    : spec.data;
  const report = sceneTextFit(definition.descriptor, data);
  const observed: (Omit<FittedSceneText, 'part'> & { node: SVGElement })[] = [];
  const build = createStoryboardStage(
    definition,
    { ...spec, data },
    theme,
    { locale },
    (layout) => {
      const cut = omittedText(layout.text, layout.lines);
      if (!includeAll && !cut) return;
      observed.push({
        node: layout.node,
        slot: layout.slot,
        sourcePath: layout.sourcePath,
        rendered: layout.lines.join(' '),
        cut,
        capacity: estimateCapacity(layout, locale),
      });
    },
  );
  const { stage } = build('');
  stage.steps.forEach((_, index) => {
    stage.render(stepEnd(stage, index));
  });
  for (const { node, ...fit } of observed) {
    const part = node.getAttribute('part');
    if (part !== null) report.report({ ...fit, part });
  }
  stage.dispose();
  return { warnings: [...report.warnings.values()], capacities: report.capacities };
}
