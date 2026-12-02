// eslint-disable-next-line @nx/enforce-module-boundaries -- Bundle the dependency-free native SVG writer into the contained server.
import { renderSvgStoryboard as renderScene } from '../../../animation/src/storyboard/render.js';
import { storyboardThemes } from '../generated/scene-tools.js';
import type { PreparedExport } from './input.js';

export function renderSvgStoryboard(options: PreparedExport): {
  format: 'svg';
  ok: true;
  errors: string[];
  frames: { scene: number; step: number; time: number; say: string; svg: string }[];
  diagnostics?: string[];
} {
  const theme = storyboardThemes[options.theme][options.scheme];
  const diagnostics = new Set<string>();
  const frames = options.scenes.flatMap(({ spec, definition, locale }, scene) => {
    const result = renderScene(definition, spec, theme, {
      locale,
      width: options.width,
      height: options.height,
    });
    for (const diagnostic of result.diagnostics) diagnostics.add(diagnostic);
    return result.frames.map((frame, step) => ({ scene, step, ...frame }));
  });
  return {
    format: 'svg',
    ok: true,
    errors: [],
    frames,
    ...(diagnostics.size ? { diagnostics: [...diagnostics] } : {}),
  };
}
