import { frameRates, transitions } from './explainer-validation.js';

type SceneSchema = Readonly<Record<string, unknown>> & { readonly properties: object };

/** Compose the closed explainer schema from the allowed scene schemas. */
export function explainerSchema(
  sceneSchemas: readonly SceneSchema[],
): Readonly<Record<string, unknown>> {
  const scenes = sceneSchemas.map((schema) => ({
    ...schema,
    properties: { ...schema.properties, transition: { enum: transitions } },
  }));
  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    title: 'Animation explainer',
    type: 'object',
    required: ['title', 'frame', 'scenes'],
    additionalProperties: false,
    properties: {
      title: { type: 'string', pattern: '\\S' },
      locale: { type: 'string', minLength: 1, $comment: 'BCP 47 language tag, checked at runtime' },
      frame: {
        type: 'object',
        required: ['aspect', 'fps'],
        additionalProperties: false,
        properties: { aspect: { const: '16:9' }, fps: { enum: frameRates } },
      },
      scenes: { type: 'array', minItems: 1, items: scenes.length ? { oneOf: scenes } : false },
    },
  };
}
