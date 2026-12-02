import type { SceneSpec } from '../contracts/scene-definition.js';
import { type SceneDefinition, Stage } from '../engine/stage.js';
import { stepEnd } from '../player/player-clock.js';
import { sceneEase } from '../player/scene-theme.js';
import { standaloneSvg } from './svg-document.js';
import { type StoryboardMeasure, storyboardMeasurer } from './text-measurer.js';

interface StoryboardFrame {
  time: number;
  say: string;
  svg: string;
}

/** Builds held SVG frames from catalog-validated content and resolved theme tokens. */
export function renderSvgStoryboard<Data>(
  definition: SceneDefinition<Data>,
  spec: SceneSpec<Data>,
  theme: Readonly<Record<string, string>>,
  options: { locale?: string; width?: number; height?: number } = {},
): { frames: StoryboardFrame[]; diagnostics: string[] } {
  const diagnostics = new Set<string>();
  const forRole = (role: 'body' | 'display' | 'mono') =>
    storyboardMeasurer(theme[`font-${role}`] ?? '', (message) => {
      diagnostics.add(message);
    });
  const metrics = { body: forRole('body'), display: forRole('display'), mono: forRole('mono') };
  const measurement: StoryboardMeasure = (value, size, weight, font) =>
    metrics[font ?? 'body'](value, size, weight);
  const units = (name: string) => {
    const token = theme[name] ?? '';
    const value = Number.parseFloat(token);
    if (!Number.isFinite(value)) throw new Error(`Invalid storyboard token "${name}".`);
    return token.endsWith('rem') ? value * 16 : value;
  };
  const frames = spec.say.map((say, index) => {
    const frame = standaloneSvg(say, theme, measurement, options);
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
      measureText: measurement,
    });
    const time = stepEnd(stage, index);
    stage.render(time);
    return { time, say, svg: frame.serialize() };
  });
  return { frames, diagnostics: [...diagnostics] };
}
