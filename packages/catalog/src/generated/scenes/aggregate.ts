// GENERATED from the Animation custom elements and scene descriptor.
import type { CatalogEntry } from '../../validate.js';
import type { SceneDescriptor } from './scene-definition.js';
export const entry: CatalogEntry = {
  "description": "Presents a token-themed, narrated scene.",
  "events": {
    "ki-end": "Reports completion after the final hold.",
    "ki-step": "Reports the entered step and its supplied narration."
  },
  "props": {
    "autoplay": {
      "type": "boolean",
      "description": "Start playing on initial valid input.",
      "default": true
    },
    "controls": {
      "type": "boolean",
      "description": "Show the controls and enable pointer play on the stage.",
      "default": true
    },
    "controls-label": {
      "type": "string",
      "description": "Name of the playback controls group.",
      "default": "Playback controls"
    },
    "error-label": {
      "type": "string",
      "description": "Heading of the invalid input alert.",
      "default": "Unable to display scene"
    },
    "locale": {
      "type": "string",
      "description": "Locale for formatting and word segmentation."
    },
    "loop": {
      "type": "boolean",
      "description": "Repeat playback after the final hold.",
      "default": true
    },
    "missing-spec-label": {
      "type": "string",
      "description": "Instruction displayed when no single spec is supplied.",
      "default": "Supply one scene spec."
    },
    "motion": {
      "type": "enum",
      "values": [
        "auto",
        "full",
        "reduced",
        "storyboard"
      ],
      "description": "Use continuous frames, step ends, the user’s motion preference or a static storyboard.",
      "default": "auto"
    },
    "next-label": {
      "type": "string",
      "description": "Label of the next step control.",
      "default": "Next step"
    },
    "pause-label": {
      "type": "string",
      "description": "Label of the pause control.",
      "default": "Pause"
    },
    "play-label": {
      "type": "string",
      "description": "Label of the play control.",
      "default": "Play"
    },
    "previous-label": {
      "type": "string",
      "description": "Label of the previous step control.",
      "default": "Previous step"
    },
    "spec": {
      "type": "string",
      "description": "Serialized scene spec. Takes precedence over a direct application/json script.",
      "required": true
    },
    "stage-label": {
      "type": "string",
      "description": "Accessible name of the stage."
    },
    "step-label": {
      "type": "string",
      "description": "Label of each step, with a {step} placeholder.",
      "default": "Step {step}"
    },
    "steps-label": {
      "type": "string",
      "description": "Name of the step selection group.",
      "default": "Steps"
    },
    "timeline-label": {
      "type": "string",
      "description": "Label of the timeline control.",
      "default": "Timeline"
    }
  },
  "slots": {},
  "tag": "ki-scene-aggregate",
  "whenNotToUse": "For a distribution whose spread or outliers matter more than its center.",
  "whenToUse": "To show how signed deviations balance around the arithmetic mean."
};
export const descriptor: SceneDescriptor = {
  "avoid": "For a distribution whose spread or outliers matter more than its center.",
  "family": "compare-and-compose",
  "fields": {
    "label": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "ml",
        "slot": "text"
      }
    },
    "result": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "big",
        "slot": "number"
      },
      "template": "{n}"
    },
    "values": {
      "item": {
        "kind": "number"
      },
      "kind": "list",
      "max": 8,
      "min": 2,
      "required": true
    }
  },
  "id": "aggregate",
  "name": "Aggregate",
  "parts": [
    {
      "pattern": "ml"
    },
    {
      "pattern": "big"
    },
    {
      "pattern": "mean"
    },
    {
      "list": "values",
      "pattern": "d{i}"
    },
    {
      "list": "values",
      "pattern": "r{i}"
    }
  ],
  "question": "What single number sums it up?",
  "schedule": {
    "profile": {
      "duration": 9.6,
      "steps": [
        [
          0,
          "Eight values."
        ],
        [
          1.8,
          "The mean is the height where they balance."
        ],
        [
          3.8,
          "Each value leaves its distance to the mean..."
        ],
        [
          5.8,
          "...those above and below cancel out..."
        ],
        [
          7.8,
          "...and a single number is left: 5."
        ]
      ]
    }
  },
  "use": "To show how signed deviations balance around the arithmetic mean."
};
export const schema: Readonly<Record<string, unknown>> = {
  "$comment": "",
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "additionalProperties": false,
  "description": "What single number sums it up?",
  "properties": {
    "data": {
      "additionalProperties": false,
      "properties": {
        "label": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        },
        "result": {
          "allOf": [
            {
              "pattern": "\\S"
            },
            {
              "pattern": "\\{n\\}"
            }
          ],
          "maxLength": 60,
          "minLength": 1,
          "type": "string"
        },
        "values": {
          "items": {
            "type": "number"
          },
          "maxItems": 8,
          "minItems": 2,
          "type": "array"
        }
      },
      "required": [
        "label",
        "result",
        "values"
      ],
      "type": "object"
    },
    "say": {
      "items": {
        "maxLength": 280,
        "pattern": "\\S",
        "type": "string"
      },
      "maxItems": 5,
      "minItems": 5,
      "type": "array"
    },
    "type": {
      "const": "aggregate"
    }
  },
  "required": [
    "type",
    "data",
    "say"
  ],
  "title": "Aggregate",
  "type": "object"
};
