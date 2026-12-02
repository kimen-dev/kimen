import type { SceneSpec } from './generated/scenes/scene-definition.js';
import type { SceneTextCapacity, SceneTextFitWarning } from './generated/scenes/scene-text-fit.js';

export declare function fitLayout(
  spec: SceneSpec<unknown>,
  describe?: boolean,
  locale?: string,
): {
  readonly warnings: readonly SceneTextFitWarning[];
  readonly capacities: Readonly<Record<string, SceneTextCapacity>>;
};
