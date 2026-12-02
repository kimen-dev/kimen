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
  "tag": "ki-scene-distribution",
  "whenNotToUse": "For a single average or a relationship between two variables.",
  "whenToUse": "To show where observations cluster and identify the largest observation."
};
export const descriptor: SceneDescriptor = {
  "avoid": "For a single average or a relationship between two variables.",
  "family": "compare-and-compose",
  "fields": {
    "axis": {
      "item": {
        "kind": "text",
        "max": 60,
        "min": 1,
        "nonblank": true,
        "target": {
          "pattern": "tk{i}",
          "slot": "text"
        }
      },
      "kind": "list",
      "max": 6,
      "min": 2,
      "required": true
    },
    "binCount": {
      "kind": "integer",
      "max": 8,
      "min": 2,
      "required": true
    },
    "note": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "target": {
        "pattern": "note",
        "slot": "text"
      }
    },
    "outlier": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "target": {
        "pattern": "co",
        "slot": "text"
      }
    },
    "samples": {
      "item": {
        "kind": "number",
        "max": 1,
        "min": 0
      },
      "kind": "list",
      "max": 30,
      "min": 2,
      "required": true
    }
  },
  "id": "distribution",
  "name": "Distribution",
  "parts": [
    {
      "list": "axis",
      "pattern": "tk{i}"
    },
    {
      "list": "samples",
      "pattern": "d{i}"
    },
    {
      "pattern": "ax"
    },
    {
      "pattern": "co"
    },
    {
      "pattern": "co-line"
    },
    {
      "pattern": "note"
    }
  ],
  "question": "How are the values spread?",
  "schedule": {
    "profile": {
      "duration": 9,
      "steps": [
        [
          0,
          "Each dot is one API request."
        ],
        [
          1.8,
          "Each falls into its time bin and stacks up."
        ],
        [
          4.6,
          "Most take between 100 and 300 ms."
        ],
        [
          6.6,
          "And one takes 750 ms: the outlier."
        ]
      ]
    }
  },
  "use": "To show where observations cluster and identify the largest observation."
};
export const schema: Readonly<Record<string, unknown>> = {
  "$comment": "",
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "additionalProperties": false,
  "description": "How are the values spread?",
  "properties": {
    "data": {
      "additionalProperties": false,
      "properties": {
        "axis": {
          "items": {
            "maxLength": 60,
            "minLength": 1,
            "pattern": "\\S",
            "type": "string"
          },
          "maxItems": 6,
          "minItems": 2,
          "type": "array"
        },
        "binCount": {
          "maximum": 8,
          "minimum": 2,
          "type": "integer"
        },
        "note": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        },
        "outlier": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        },
        "samples": {
          "items": {
            "maximum": 1,
            "minimum": 0,
            "type": "number"
          },
          "maxItems": 30,
          "minItems": 2,
          "type": "array"
        }
      },
      "required": [
        "axis",
        "binCount",
        "samples"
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
      "const": "distribution"
    }
  },
  "required": [
    "type",
    "data",
    "say"
  ],
  "title": "Distribution",
  "type": "object"
};
