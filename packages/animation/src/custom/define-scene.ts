import type { SceneFields, Schedule, Step } from '../contracts/scene-definition.js';
import { sceneIssueText, validateScene } from '../contracts/scene-validation.js';
import { type SceneDefinition, Stage } from '../engine/stage.js';
import { stepEnd } from '../player/player-clock.js';
import { sceneEase, textMeasurer } from '../player/scene-theme.js';
import { checkCustomScene, type CustomSceneResult } from './check-custom-scene.js';
import { sceneRegistry } from './registry.js';

/** A trusted browser definition with a synchronous builder and sample data for its trial render. */
export interface CustomSceneDefinition<Data extends object = Record<string, unknown>> {
  readonly id: string;
  readonly name?: string;
  readonly duration: number;
  readonly steps: readonly Step[];
  readonly fields?: SceneFields;
  readonly example?: Data;
  build(stage: Stage<Data>, data: Data, timing: Schedule): void;
}

/** Trial-render and register a trusted browser scene for ki-scene-custom. */
export function defineScene<Data extends object>(
  definition: CustomSceneDefinition<Data>,
): CustomSceneResult {
  const check = checkCustomScene(definition);
  if (!check.ok) return check;
  const host = typeof document === 'undefined' ? null : document.querySelector('body');
  if (!host) return { ok: false, errors: ['defineScene needs a browser document with a body.'] };
  const id = definition.id;
  const registry = sceneRegistry(document);
  if (registry.has(id)) return { ok: false, errors: [`Scene "${id}" already exists.`] };

  // Reserve the identity during the trial, including reentrant application code.
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.position = 'absolute';
  svg.style.visibility = 'hidden';
  const build: (...args: Parameters<CustomSceneDefinition<Data>['build']>) => unknown =
    definition.build.bind(definition);
  try {
    registry.set(id, undefined);
    const schedule: Schedule = {
      duration: definition.duration,
      steps: definition.steps.map(([time, say]) => Object.freeze([time, say] as const)),
    };
    Object.freeze(schedule.steps);
    Object.freeze(schedule);
    const compiled: SceneDefinition<unknown> = {
      descriptor: {
        id,
        family: 'custom',
        name: definition.name ?? id,
        question: '',
        use: '',
        avoid: '',
        fields: structuredClone(definition.fields ?? {}),
        parts: [],
        schedule: { profile: schedule },
      },
      build(stage, data, timing) {
        const output = build(stage, data as Data, timing);
        if (
          output !== null &&
          (typeof output === 'object' || typeof output === 'function') &&
          typeof (output as { then?: unknown }).then === 'function'
        ) {
          void Promise.resolve(output).catch(() => undefined);
          throw new Error('Scene builders must be synchronous.');
        }
      },
    };
    const example = {
      type: id,
      data: definition.example ?? {},
      say: schedule.steps.map(([, say]) => say),
    };
    const result = validateScene(compiled.descriptor, example);
    if (!result.ok) return { ok: false, errors: result.issues.map(sceneIssueText) };

    host.append(svg);
    const stage = new Stage(svg, compiled, result.value.data, {
      locale: 'en',
      fontScale: 1,
      radiusScale: 1,
      rise: 8,
      ease: sceneEase(''),
      measureText: textMeasurer(svg, 'ltr'),
    });
    for (const index of schedule.steps.keys()) stage.render(stepEnd(schedule, index));
    registry.set(id, compiled);
    return { ok: true, errors: [] };
  } catch (error) {
    return {
      ok: false,
      errors: [`Build failed: ${error instanceof Error ? error.message : String(error)}`],
    };
  } finally {
    if (registry.get(id) === undefined) registry.delete(id);
    svg.remove();
  }
}
