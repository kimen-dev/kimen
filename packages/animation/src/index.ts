export { Stage } from './engine/stage.js';
export type {
  BoxOptions,
  LineOptions,
  MarkFill,
  StageDefinition,
  StageOptions,
  SeriesInk,
  TextAnchor,
  TextInk,
  TextOptions,
} from './engine/stage.js';
export type { MeasureText, TextFamily, TextMetrics } from './engine/metrics.js';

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
export type { FittedSceneText, SceneTextCapacity } from './contracts/scene-text-fit.js';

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

export { storyboardFrames } from './engine/storyboard.js';
export type { StoryboardFrame } from './engine/storyboard.js';

export { checkCustomScene, type CustomSceneResult } from './custom/check-custom-scene.js';
export { defineScene, type CustomSceneDefinition } from './custom/define-scene.js';
