// GENERATED from packages/animation/src/contracts/explainer-validation.ts.
import type { SceneDescriptor, SceneSpec } from './scene-definition.js';
import {
  isRecord,
  readSceneInput,
  type SceneIssue,
  sceneIssueText,
  validateScene,
} from './scene-validation.js';

export interface ExplainerScene extends SceneSpec<unknown> {
  readonly transition: 'cut' | 'fade';
}

export interface ExplainerSpec {
  readonly title: string;
  readonly locale?: string;
  readonly frame: { readonly aspect: '16:9'; readonly fps: 24 | 25 | 30 | 50 | 60 };
  readonly scenes: readonly ExplainerScene[];
}

export const frameRates = [
  24, 25, 30, 50, 60,
] as const satisfies readonly ExplainerSpec['frame']['fps'][];
export const transitions = [
  'cut',
  'fade',
] as const satisfies readonly ExplainerScene['transition'][];

export type ExplainerValidation =
  | {
      readonly ok: true;
      readonly value: ExplainerSpec;
      readonly issues: readonly [];
      readonly errors: readonly [];
    }
  | {
      readonly ok: false;
      readonly issues: readonly SceneIssue[];
      readonly errors: readonly string[];
    };

function explainerFailure(issues: readonly SceneIssue[]): ExplainerValidation {
  return { ok: false, issues, errors: issues.map(sceneIssueText) };
}

function canonicalLocale(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  try {
    return Intl.getCanonicalLocales(value)[0];
  } catch {
    return undefined;
  }
}

/** Validate a complete piece using the same closed rules as standalone scenes. */
export function validateExplainerSpec(
  descriptors: readonly SceneDescriptor[],
  input: unknown,
  locale?: string,
): ExplainerValidation {
  const parsed = readSceneInput(input);
  if (!parsed.ok) return explainerFailure(parsed.issues);
  const { value } = parsed;
  const issues: SceneIssue[] = [];
  const add = (code: string, path: string, message: string) => {
    issues.push({ code, path, message });
  };
  const closed = (record: Record<string, unknown>, fields: readonly string[], prefix = '') => {
    for (const key of Object.keys(record).sort()) {
      if (!fields.includes(key)) add('unknown-field', prefix + key, 'is not an explainer field');
    }
  };

  closed(value, ['title', 'locale', 'frame', 'scenes']);
  const title = value['title'];
  if (typeof title !== 'string' || !/\S/u.test(title))
    add('title', 'title', 'must be nonblank text');

  const pieceLocale = canonicalLocale(value['locale']);
  if (Object.hasOwn(value, 'locale') && !pieceLocale)
    add('locale', 'locale', 'must be a BCP 47 language tag');

  const frame = value['frame'];
  if (!isRecord(frame)) add('type', 'frame', 'must be an object');
  else {
    closed(frame, ['aspect', 'fps'], 'frame.');
    if (frame['aspect'] !== '16:9') add('enum', 'frame.aspect', 'must be 16:9');
    if (!frameRates.some((fps) => fps === frame['fps']))
      add('enum', 'frame.fps', `must be one of: ${frameRates.join(', ')}`);
  }

  const scenes: ExplainerScene[] = [];
  const entries = value['scenes'];
  if (!Array.isArray(entries) || entries.length === 0)
    add('list-length', 'scenes', 'must be a list with at least one scene');
  else
    entries.forEach((entry: unknown, index) => {
      const path = `scenes[${String(index)}]`;
      if (!isRecord(entry)) {
        add('type', path, 'must be an object');
        return;
      }
      const { transition = 'cut', ...scene } = entry;
      if (transition !== 'cut' && transition !== 'fade')
        add('enum', `${path}.transition`, `must be one of: ${transitions.join(', ')}`);
      const descriptor = descriptors.find(({ id }) => id === scene['type']);
      if (!descriptor) {
        add('scene-type', `${path}.type`, 'must name a supported scene type');
        return;
      }
      const result = validateScene(descriptor, scene, locale ?? pieceLocale);
      if (result.ok)
        scenes.push({ ...result.value, transition: transition === 'fade' ? 'fade' : 'cut' });
      else
        for (const issue of result.issues)
          add(issue.code, issue.path ? `${path}.${issue.path}` : path, issue.message);
    });

  if (issues.length) return explainerFailure(issues);
  return {
    ok: true,
    value: {
      title: title as string,
      ...(pieceLocale ? { locale: pieceLocale } : {}),
      frame: structuredClone(frame) as ExplainerSpec['frame'],
      scenes,
    },
    issues: [],
    errors: [],
  };
}
