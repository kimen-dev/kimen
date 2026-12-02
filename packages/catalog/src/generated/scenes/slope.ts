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
  "tag": "ki-scene-slope",
  "whenNotToUse": "Use trend for many moments or before-after for a single qualitative change.",
  "whenToUse": "To connect the same measurements across two moments on one scale."
};
export const descriptor: SceneDescriptor = {
  "avoid": "Use trend for many moments or before-after for a single qualitative change.",
  "family": "compare-and-compose",
  "fields": {
    "left": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "hl",
        "slot": "text"
      }
    },
    "note": {
      "kind": "text",
      "max": 60,
      "target": {
        "pattern": "note",
        "slot": "text"
      }
    },
    "right": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "hr",
        "slot": "text"
      }
    },
    "rows": {
      "item": {
        "fields": {
          "left": {
            "kind": "text",
            "max": 60,
            "min": 1,
            "nonblank": true,
            "pattern": {
              "code": "endpoint-format",
              "message": "must contain a label, two spaces and a decimal value with an optional unit",
              "source": "^\\S(?:[^\\r\\n]{0,58}\\S)? {2,}(?<amount>(?<value>[+−-]?(?:[0-9]{1,7}(?:\\.[0-9]{1,8})?|\\.[0-9]{1,8}))(?: ?(?<unit>[^\\s.0-9][^\\s0-9]*))?)$"
            },
            "required": true,
            "target": {
              "pattern": "tl{i}",
              "slot": "text"
            }
          },
          "right": {
            "kind": "text",
            "max": 60,
            "min": 1,
            "nonblank": true,
            "pattern": {
              "code": "endpoint-format",
              "message": "must contain a decimal value with an optional unit, two spaces and a label",
              "source": "^(?<amount>(?<value>[+−-]?(?:[0-9]{1,7}(?:\\.[0-9]{1,8})?|\\.[0-9]{1,8}))(?: ?(?<unit>[^\\s.0-9][^\\s0-9]*))?) {2,}\\S(?:[^\\r\\n]{0,58}\\S)?$"
            },
            "required": true,
            "target": {
              "pattern": "tr{i}",
              "slot": "text"
            }
          }
        },
        "kind": "object"
      },
      "kind": "list",
      "max": 6,
      "min": 2,
      "required": true
    }
  },
  "id": "slope",
  "name": "Slope chart",
  "parts": [
    {
      "pattern": "al"
    },
    {
      "pattern": "ar"
    },
    {
      "pattern": "hl"
    },
    {
      "pattern": "hr"
    },
    {
      "list": "rows",
      "pattern": "l{i}"
    },
    {
      "list": "rows",
      "pattern": "p{i}"
    },
    {
      "list": "rows",
      "pattern": "q{i}"
    },
    {
      "list": "rows",
      "pattern": "tl{i}"
    },
    {
      "list": "rows",
      "pattern": "tr{i}"
    },
    {
      "list": "rows",
      "pattern": "leader-left{i}"
    },
    {
      "list": "rows",
      "pattern": "leader-right{i}"
    },
    {
      "pattern": "note"
    }
  ],
  "question": "What went up and what went down?",
  "rules": [
    {
      "code": "endpoint-unit",
      "kind": "measurement-unit",
      "left": "left",
      "message": "must use the same unit across all endpoints",
      "path": "rows",
      "right": "right",
      "source": "rows"
    }
  ],
  "schedule": {
    "profile": {
      "duration": 8.4,
      "steps": [
        [
          0,
          "See the first set of measurements."
        ],
        [
          2.2,
          "Each line joins the two measurements for an item."
        ],
        [
          4.6,
          "The slopes show the direction of change."
        ],
        [
          6.2,
          "Look at the highlighted change."
        ]
      ]
    }
  },
  "use": "To connect the same measurements across two moments on one scale."
};
export const schema: Readonly<Record<string, unknown>> = {
  "$comment": "endpoint-unit: data.rows must use the same unit across all endpoints",
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "additionalProperties": false,
  "description": "What went up and what went down?",
  "properties": {
    "data": {
      "additionalProperties": false,
      "properties": {
        "left": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        },
        "note": {
          "maxLength": 60,
          "type": "string"
        },
        "right": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        },
        "rows": {
          "items": {
            "additionalProperties": false,
            "properties": {
              "left": {
                "allOf": [
                  {
                    "pattern": "\\S"
                  },
                  {
                    "pattern": "^\\S(?:[^\\r\\n]{0,58}\\S)? {2,}(?<amount>(?<value>[+−-]?(?:[0-9]{1,7}(?:\\.[0-9]{1,8})?|\\.[0-9]{1,8}))(?: ?(?<unit>[^\\s.0-9][^\\s0-9]*))?)$"
                  }
                ],
                "maxLength": 60,
                "minLength": 1,
                "type": "string"
              },
              "right": {
                "allOf": [
                  {
                    "pattern": "\\S"
                  },
                  {
                    "pattern": "^(?<amount>(?<value>[+−-]?(?:[0-9]{1,7}(?:\\.[0-9]{1,8})?|\\.[0-9]{1,8}))(?: ?(?<unit>[^\\s.0-9][^\\s0-9]*))?) {2,}\\S(?:[^\\r\\n]{0,58}\\S)?$"
                  }
                ],
                "maxLength": 60,
                "minLength": 1,
                "type": "string"
              }
            },
            "required": [
              "left",
              "right"
            ],
            "type": "object"
          },
          "maxItems": 6,
          "minItems": 2,
          "type": "array"
        }
      },
      "required": [
        "left",
        "right",
        "rows"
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
      "const": "slope"
    }
  },
  "required": [
    "type",
    "data",
    "say"
  ],
  "title": "Slope chart",
  "type": "object"
};
