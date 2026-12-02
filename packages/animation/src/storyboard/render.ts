import type { SceneSpec } from '../contracts/scene-definition.js';
import { type SceneDefinition, Stage } from '../engine/stage.js';
import type { TextLayout, TextLayoutSvg } from '../engine/text-layout.js';
import { stepEnd } from '../player/player-clock.js';
import { sceneEase } from '../player/scene-theme.js';
import { standaloneSvg } from './svg-document.js';
import { type StoryboardMeasure, storyboardMeasurer } from './text-measurer.js';

interface StoryboardFrame {
  time: number;
  say: string;
  svg: string;
}

/** Create a Stage with the same SVG sink and font metrics used by Node export. */
export function createStoryboardStage<Data>(
  definition: SceneDefinition<Data>,
  spec: SceneSpec<Data>,
  theme: Readonly<Record<string, string>>,
  options: { locale?: string; width?: number; height?: number } = {},
  observeTextLayout?: (layout: TextLayout) => void,
  diagnostic?: (message: string) => void,
): (say: string) => { stage: Stage<Data>; serialize: () => string } {
  const metrics = {
    body: storyboardMeasurer(theme['font-body'] ?? '', diagnostic),
    display: storyboardMeasurer(theme['font-display'] ?? '', diagnostic),
    mono: storyboardMeasurer(theme['font-mono'] ?? '', diagnostic),
  };
  const measureText: StoryboardMeasure = (value, size, weight, font) =>
    metrics[font ?? 'body'](value, size, weight);
  const units = (name: string) => {
    const token = theme[name] ?? '';
    const value = Number.parseFloat(token);
    if (!Number.isFinite(value)) throw new Error(`Invalid storyboard token "${name}".`);
    return token.endsWith('rem') ? value * 16 : value;
  };
  return (say: string) => {
    const frame = standaloneSvg(say, theme, measureText, options);
    if (observeTextLayout) (frame.element as TextLayoutSvg).observeTextLayout = observeTextLayout;
    const stage = new Stage(frame.element, definition, spec.data, {
      locale: options.locale ?? 'en',
      fontScale: units('font-scale'),
      radiusScale: units('radius') / 10,
      labelSize: units('label-size'),
      detailSize: units('detail-size'),
      labelWeight: units('label-weight'),
      noteWeight: units('note-weight'),
      rise: units('rise'),
      dim: units('dim'),
      ease: sceneEase(theme['easing'] ?? ''),
      measureText,
    });
    return { stage, serialize: () => frame.serialize() };
  };
}

/** Builds held SVG frames from catalog-validated content and resolved theme tokens. */
export function renderSvgStoryboard<Data>(
  definition: SceneDefinition<Data>,
  spec: SceneSpec<Data>,
  theme: Readonly<Record<string, string>>,
  options: { locale?: string; width?: number; height?: number } = {},
): { frames: StoryboardFrame[]; diagnostics: string[] } {
  const diagnostics = new Set<string>();
  const build = createStoryboardStage(definition, spec, theme, options, undefined, (message) => {
    diagnostics.add(message);
  });
  const frames = spec.say.map((say, index) => {
    const { stage, serialize } = build(say);
    const time = stepEnd(stage, index);
    stage.render(time);
    return { time, say, svg: serialize() };
  });
  return { frames, diagnostics: [...diagnostics] };
}
