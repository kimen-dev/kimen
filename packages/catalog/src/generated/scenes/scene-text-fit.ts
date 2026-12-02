// GENERATED from packages/animation/src/contracts/scene-text-fit.ts.
import type { SceneDescriptor, SceneField } from './scene-definition.js';

export interface SceneTextCapacity {
  /** Available width in the scene's authored SVG units. */
  readonly width: number;
  readonly lines: number;
  /** Estimate for mixed Latin text. Actual fit depends on glyphs and font shaping. */
  readonly approximateGraphemes: number;
}

export interface SceneTextFitWarning {
  readonly code: 'text-fit';
  readonly path: string;
  readonly part: string;
  readonly capacity: SceneTextCapacity;
  readonly text: string;
  readonly rendered: string;
  readonly cut: string;
}

export interface FittedSceneText {
  readonly sourcePath?: string;
  readonly part: string;
  readonly slot: NonNullable<SceneField['target']>['slot'];
  readonly text: string;
  readonly rendered: string;
  readonly cut: string;
  readonly capacity: SceneTextCapacity;
}

interface TextField {
  readonly path: string;
  readonly fieldPath: string;
  readonly text: string;
  readonly part?: string;
  readonly slot?: FittedSceneText['slot'];
}

function textFields(descriptor: SceneDescriptor, data: unknown): TextField[] {
  const fields: TextField[] = [];
  function visit(field: SceneField, value: unknown, path: string, indexes: readonly number[]) {
    if (field.kind === 'list' && Array.isArray(value)) {
      value.forEach((item: unknown, i) => {
        visit(field.item, item, `${path}[${String(i)}]`, [...indexes, i]);
      });
    } else if (field.kind === 'object' && typeof value === 'object' && value !== null) {
      for (const [key, child] of Object.entries(field.fields)) {
        visit(
          child,
          Object.getOwnPropertyDescriptor(value, key)?.value as unknown,
          `${path}.${key}`,
          indexes,
        );
      }
    } else if (field.kind === 'text' && typeof value === 'string') {
      const { target } = field;
      const i = indexes.at(-1);
      const part = i === undefined ? target?.pattern : target?.pattern.replaceAll('{i}', String(i));
      fields.push({
        path,
        fieldPath: path.replace(/\[\d+\]/gu, '[]'),
        text: value,
        ...(target && part !== undefined ? { part, slot: target.slot } : {}),
      });
    }
  }
  visit({ kind: 'object', fields: descriptor.fields }, data, 'data', []);
  return fields;
}

interface SceneTextFitReport {
  readonly capacities: Record<string, SceneTextCapacity>;
  readonly warnings: Map<string, SceneTextFitWarning>;
  readonly report: (fit: FittedSceneText) => boolean;
}

/** Associate Stage slots with validated input paths, keeping the tightest example capacity. */
export function sceneTextFit(descriptor: SceneDescriptor, data: unknown): SceneTextFitReport {
  const fields = textFields(descriptor, data);
  const warnings = new Map<string, SceneTextFitWarning>();
  const capacities: Record<string, SceneTextCapacity> = {};
  return {
    capacities,
    warnings,
    report: (fit) => {
      let changed = false;
      const matching = fit.sourcePath
        ? fields.filter(({ path }) => path === fit.sourcePath)
        : fields.filter(
            ({ part, slot }) =>
              part === fit.part &&
              (slot === fit.slot || (slot === 'text' && fit.slot === 'number')),
          );
      for (const { path, fieldPath, text } of matching) {
        const previous = capacities[fieldPath];
        if (!previous || fit.capacity.approximateGraphemes < previous.approximateGraphemes)
          capacities[fieldPath] = fit.capacity;
        const earlier = warnings.get(path);
        if (!fit.cut || (earlier && earlier.cut.length >= fit.cut.length)) continue;
        changed = true;
        warnings.set(path, {
          code: 'text-fit',
          path,
          part: fit.part,
          capacity: fit.capacity,
          text,
          rendered: fit.rendered,
          cut: fit.cut,
        });
      }
      return changed;
    },
  };
}

export function sceneTextWarningMessage({ path, capacity, cut }: SceneTextFitWarning): string {
  return `${path} fits approximately ${String(capacity.approximateGraphemes)} graphemes and cuts ${JSON.stringify(cut)}.`;
}
