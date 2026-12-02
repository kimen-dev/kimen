/* eslint-disable @nx/enforce-module-boundaries -- Workspace-only inputs for the bundled Animation renderer. */
import { sceneDefinitions } from '../generated/scene-tools.js';

import {
  sceneSchedule,
  type SceneSpec,
  type Schedule,
  type Step,
} from '../../../animation/src/contracts/scene-definition.js';
import {
  sceneIssueText,
  validateScene,
} from '../../../animation/src/contracts/scene-validation.js';
import type { SceneDefinition } from '../../../animation/src/engine/stage.js';
import type { VideoSize } from './bytes.js';
import type { Fps, Transition } from './timeline.js';

export interface ExportOptions {
  readonly spec?: unknown;
  readonly frame?:
    | { readonly aspect?: '16:9' | undefined; readonly fps?: Fps | undefined }
    | undefined;
  readonly size?: { readonly width: number; readonly height: number } | undefined;
  readonly theme?: 'onmars' | 'material3' | undefined;
  readonly scheme?: 'light' | 'dark' | undefined;
  readonly outputDir?: string | undefined;
}

export const maxSeconds = 60;
const maxSteps = 120;

interface PreparedScene {
  readonly tag: string;
  readonly definition: SceneDefinition<unknown>;
  readonly locale: string;
  readonly spec: SceneSpec<unknown>;
  readonly schedule: Schedule;
  readonly duration: number;
  readonly transition: Transition;
  readonly cues: readonly Step[];
}

export interface PreparedExport extends VideoSize {
  readonly scenes: readonly PreparedScene[];
  readonly explainer: boolean;
  readonly theme: NonNullable<ExportOptions['theme']>;
  readonly scheme: NonNullable<ExportOptions['scheme']>;
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function checkKeys(object: Record<string, unknown>, keys: readonly string[], label: string) {
  const extra = Object.keys(object).filter((key) => !keys.includes(key));
  if (extra.length) throw new Error(`${label} has unknown fields: ${extra.join(', ')}.`);
}

function locale(input: unknown, fallback: string): string {
  if (input === undefined) return fallback;
  if (typeof input === 'string') {
    try {
      const [tag] = Intl.getCanonicalLocales(input);
      if (tag) return tag;
    } catch {
      // Report a consistent input error for an invalid language tag.
    }
  }
  throw new Error('Use a valid BCP 47 locale such as "en" or "es-ES".');
}

function pieceFrame(input: unknown): Fps | undefined {
  if (input === undefined) return undefined;
  if (!record(input)) throw new Error('The explainer frame must be an object.');
  checkKeys(input, ['aspect', 'fps'], 'The explainer frame');
  if (input['aspect'] !== undefined && input['aspect'] !== '16:9') {
    throw new Error('The explainer frame aspect must be 16:9.');
  }
  const fps = input['fps'];
  if (fps === undefined || fps === 24 || fps === 25 || fps === 30 || fps === 50 || fps === 60)
    return fps;
  throw new Error('The explainer frame rate must be 24, 25, 30, 50 or 60 fps.');
}

export function prepareExport(options: ExportOptions): PreparedExport {
  const width = options.size?.width ?? 1920;
  const height = options.size?.height ?? 1080;
  if (
    width <= 0 ||
    height <= 0 ||
    width > 1920 ||
    height > 1080 ||
    width * 9 !== height * 16 ||
    height % 2 !== 0
  ) {
    throw new Error('Use even 16:9 dimensions between 32 × 18 and 1920 × 1080.');
  }

  let raw = options.spec;
  if (typeof raw === 'string') {
    if (Buffer.byteLength(raw) > 262_144) throw new Error('The spec exceeds 256 KiB.');
    try {
      raw = JSON.parse(raw) as unknown;
    } catch {
      throw new Error('The spec must be valid JSON.');
    }
  }
  if (!record(raw)) throw new Error('Supply a Kimen scene or explainer spec.');
  if (Buffer.byteLength(JSON.stringify(raw)) > 262_144)
    throw new Error('The spec exceeds 256 KiB.');
  const explainer = Object.hasOwn(raw, 'scenes');
  if (explainer) {
    checkKeys(raw, ['title', 'locale', 'frame', 'scenes'], 'The explainer');
    if (typeof raw['title'] !== 'string' || !raw['title'].trim() || raw['title'].length > 280)
      throw new Error('The explainer needs a title of 1 to 280 characters.');
  }
  const inputs = explainer ? raw['scenes'] : [raw];
  if (!Array.isArray(inputs) || inputs.length === 0 || inputs.length > 24)
    throw new Error('Use between 1 and 24 scenes.');
  const pieceLocale = explainer ? locale(raw['locale'], 'en') : 'en';
  const authoredFps = explainer ? pieceFrame(raw['frame']) : undefined;
  const issues: string[] = [];
  const scenes = (inputs as unknown[]).flatMap<PreparedScene>((input, index) => {
    try {
      const label = `Scene ${String(index + 1)}`;
      if (!record(input)) throw new Error('expected a scene spec object');
      const { locale: providedLocale, transition = 'cut', ...spec } = input;
      if (transition !== 'cut' && transition !== 'fade')
        throw new Error('transition must be cut or fade');
      if (!explainer && Object.hasOwn(input, 'transition'))
        throw new Error('transition applies to scenes in an explainer');
      const sceneLocale = locale(providedLocale, pieceLocale);
      const type = spec['type'];
      const definition =
        typeof type === 'string' && Object.hasOwn(sceneDefinitions, type)
          ? sceneDefinitions[type]
          : undefined;
      if (!definition) throw new Error(`unknown scene type ${JSON.stringify(type ?? null)}`);
      const result = validateScene(definition.descriptor, spec, sceneLocale);
      if (!result.ok) {
        issues.push(...result.issues.map((issue) => `${label}: ${sceneIssueText(issue)}`));
        return [];
      }
      const schedule = sceneSchedule(definition.descriptor, result.value.data);
      return [
        {
          definition,
          tag: `ki-scene-${definition.descriptor.id}`,
          locale: sceneLocale,
          spec: result.value,
          schedule,
          duration: schedule.duration,
          transition,
          cues: schedule.steps.map(
            ([time, example], step) => [time, result.value.say[step] ?? example] as const,
          ),
        },
      ];
    } catch (error) {
      issues.push(
        `Scene ${String(index + 1)}: ${error instanceof Error ? error.message : String(error)}`,
      );
      return [];
    }
  });
  if (issues.length) throw new Error(issues.slice(0, 30).join('\n'));
  if (scenes.reduce((count, scene) => count + scene.cues.length, 0) > maxSteps)
    throw new Error(`Use at most ${String(maxSteps)} steps in an export.`);
  if (scenes.reduce((duration, scene) => duration + scene.duration, 0) > maxSeconds)
    throw new Error(`Export duration cannot exceed ${String(maxSeconds)} seconds.`);
  return {
    scenes,
    explainer,
    width,
    height,
    fps: options.frame?.fps ?? authoredFps ?? 30,
    theme: options.theme ?? 'onmars',
    scheme: options.scheme ?? 'light',
  };
}
