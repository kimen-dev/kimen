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
  "tag": "ki-scene-agents",
  "whenNotToUse": "For a known formula, use Exponential. For dated events, use Timeline.",
  "whenToUse": "To show a population changing state through local interactions and the curve that emerges."
};
export const descriptor: SceneDescriptor = {
  "avoid": "For a known formula, use Exponential. For dated events, use Timeline.",
  "family": "systems-and-chance",
  "fields": {
    "chart": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "ylab",
        "slot": "text"
      }
    },
    "legend": {
      "item": {
        "kind": "text",
        "max": 60,
        "min": 1,
        "nonblank": true,
        "required": true,
        "target": {
          "pattern": "lg{i}",
          "slot": "text"
        }
      },
      "kind": "list",
      "max": 3,
      "min": 3,
      "required": true
    },
    "note": {
      "kind": "text",
      "max": 60,
      "target": {
        "pattern": "note",
        "slot": "text"
      }
    }
  },
  "id": "agents",
  "name": "Agent simulation",
  "parts": [
    {
      "pattern": "enclosure"
    },
    {
      "pattern": "sim"
    },
    {
      "pattern": "axes"
    },
    {
      "pattern": "curve"
    },
    {
      "pattern": "ylab"
    },
    {
      "pattern": "note"
    },
    {
      "list": "legend",
      "pattern": "lg{i}"
    },
    {
      "list": "legend",
      "pattern": "lgd{i}"
    }
  ],
  "question": "What comes out of many simple rules?",
  "schedule": {
    "profile": {
      "duration": 9.2,
      "steps": [
        [
          0,
          "Fifty people move at random."
        ],
        [
          1.8,
          "One gets infected..."
        ],
        [
          3.4,
          "...every contact passes it on and the curve shoots up..."
        ],
        [
          6.2,
          "...until few people are left to infect."
        ]
      ]
    }
  },
  "use": "To show a population changing state through local interactions and the curve that emerges."
};
export const schema: Readonly<Record<string, unknown>> = {
  "$comment": "",
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "additionalProperties": false,
  "description": "What comes out of many simple rules?",
  "properties": {
    "data": {
      "additionalProperties": false,
      "properties": {
        "chart": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        },
        "legend": {
          "items": {
            "maxLength": 60,
            "minLength": 1,
            "pattern": "\\S",
            "type": "string"
          },
          "maxItems": 3,
          "minItems": 3,
          "type": "array"
        },
        "note": {
          "maxLength": 60,
          "type": "string"
        }
      },
      "required": [
        "chart",
        "legend"
      ],
      "type": "object"
    },
    "say": {
      "items": {
        "maxLength": 280,
        "pattern": "\\S",
        "type": "string"
      },
      "maxItems": 4,
      "minItems": 4,
      "type": "array"
    },
    "type": {
      "const": "agents"
    }
  },
  "required": [
    "type",
    "data",
    "say"
  ],
  "title": "Agent simulation",
  "type": "object"
};
