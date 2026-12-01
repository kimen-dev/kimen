export { Stage } from './engine/stage.js';
export type {
  BoxOptions,
  LineOptions,
  StageDefinition,
  StageOptions,
  TextOptions,
} from './engine/stage.js';
export type { MeasureText, TextMetrics } from './engine/metrics.js';

export type {
  Schedule,
  SceneDescriptor,
  SceneField,
  SceneFields,
  SceneRule,
  SceneSpec,
  Step,
} from './contracts/scene-definition.js';
export type { SceneDefinition } from './engine/stage.js';

export type {
  ElementOptions,
  FrameState,
  PaintRole,
  PositionOptions,
  Target,
  Timed,
  TravelOptions,
  WordBounds,
} from './engine/stage.js';

export { checkCustomScene, type CustomSceneResult } from './custom/check-custom-scene.js';
export { defineScene, type CustomSceneDefinition } from './custom/define-scene.js';
