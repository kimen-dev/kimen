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
  "tag": "ki-scene-relationship",
  "whenNotToUse": "For one measure at a time or a series ordered by time.",
  "whenToUse": "To compare paired measurements with a trend, a vertical shift and a selected exception."
};
export const descriptor: SceneDescriptor = {
  "avoid": "For one measure at a time or a series ordered by time.",
  "family": "compare-and-compose",
  "fields": {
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
    "outlierPoint": {
      "fields": {
        "x": {
          "kind": "number",
          "max": 1,
          "min": 0,
          "required": true
        },
        "y": {
          "kind": "number",
          "max": 1,
          "min": 0,
          "required": true
        }
      },
      "kind": "object",
      "required": true
    },
    "points": {
      "item": {
        "fields": {
          "x": {
            "kind": "number",
            "max": 1,
            "min": 0,
            "required": true
          },
          "y": {
            "kind": "number",
            "max": 1,
            "min": 0,
            "required": true
          }
        },
        "kind": "object"
      },
      "kind": "list",
      "max": 10,
      "min": 2,
      "required": true
    },
    "shift": {
      "kind": "number",
      "max": 1,
      "min": -1,
      "required": true
    },
    "x": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "lx",
        "slot": "text"
      }
    },
    "y": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "ly",
        "slot": "text"
      }
    }
  },
  "id": "relationship",
  "name": "Relationship",
  "parts": [
    {
      "pattern": "lx"
    },
    {
      "pattern": "ly"
    },
    {
      "pattern": "co"
    },
    {
      "pattern": "note"
    },
    {
      "pattern": "ax"
    },
    {
      "pattern": "tr"
    },
    {
      "pattern": "o"
    },
    {
      "pattern": "co-line"
    },
    {
      "list": "points",
      "pattern": "p{i}"
    }
  ],
  "question": "Does one thing go with the other?",
  "schedule": {
    "profile": {
      "duration": 9.2,
      "steps": [
        [
          0,
          "Each dot is a model: size across, cost up."
        ],
        [
          2.6,
          "The trend: the bigger, the costlier."
        ],
        [
          4.6,
          "A year later, they all get cheaper."
        ],
        [
          6.8,
          "This one breaks the trend: it costs a lot for its size."
        ]
      ]
    }
  },
  "use": "To compare paired measurements with a trend, a vertical shift and a selected exception."
};
export const schema: Readonly<Record<string, unknown>> = {
  "$comment": "",
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "additionalProperties": false,
  "description": "Does one thing go with the other?",
  "properties": {
    "data": {
      "additionalProperties": false,
      "properties": {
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
        "outlierPoint": {
          "additionalProperties": false,
          "properties": {
            "x": {
              "maximum": 1,
              "minimum": 0,
              "type": "number"
            },
            "y": {
              "maximum": 1,
              "minimum": 0,
              "type": "number"
            }
          },
          "required": [
            "x",
            "y"
          ],
          "type": "object"
        },
        "points": {
          "items": {
            "additionalProperties": false,
            "properties": {
              "x": {
                "maximum": 1,
                "minimum": 0,
                "type": "number"
              },
              "y": {
                "maximum": 1,
                "minimum": 0,
                "type": "number"
              }
            },
            "required": [
              "x",
              "y"
            ],
            "type": "object"
          },
          "maxItems": 10,
          "minItems": 2,
          "type": "array"
        },
        "shift": {
          "maximum": 1,
          "minimum": -1,
          "type": "number"
        },
        "x": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        },
        "y": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        }
      },
      "required": [
        "x",
        "y",
        "points",
        "outlierPoint",
        "shift"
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
      "const": "relationship"
    }
  },
  "required": [
    "type",
    "data",
    "say"
  ],
  "title": "Relationship",
  "type": "object"
};
