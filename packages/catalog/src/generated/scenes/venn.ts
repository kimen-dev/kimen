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
  "tag": "ki-scene-venn",
  "whenNotToUse": "Use a table for several sets or versus to compare two options by criteria.",
  "whenToUse": "To show two sets, what belongs only to each and what belongs to both."
};
export const descriptor: SceneDescriptor = {
  "avoid": "Use a table for several sets or versus to compare two options by criteria.",
  "family": "compare-and-compose",
  "fields": {
    "a": {
      "fields": {
        "items": {
          "item": {
            "kind": "text",
            "max": 60,
            "min": 1,
            "nonblank": true,
            "required": true,
            "target": {
              "pattern": "a{i}",
              "slot": "text"
            }
          },
          "kind": "list",
          "max": 6,
          "min": 2,
          "required": true
        },
        "name": {
          "kind": "text",
          "max": 60,
          "min": 1,
          "nonblank": true,
          "required": true,
          "target": {
            "pattern": "ta",
            "slot": "text"
          }
        }
      },
      "kind": "object",
      "required": true
    },
    "b": {
      "fields": {
        "items": {
          "item": {
            "kind": "text",
            "max": 60,
            "min": 1,
            "nonblank": true,
            "required": true,
            "target": {
              "pattern": "b{i}",
              "slot": "text"
            }
          },
          "kind": "list",
          "max": 6,
          "min": 2,
          "required": true
        },
        "name": {
          "kind": "text",
          "max": 60,
          "min": 1,
          "nonblank": true,
          "required": true,
          "target": {
            "pattern": "tb",
            "slot": "text"
          }
        }
      },
      "kind": "object",
      "required": true
    },
    "name": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "co",
        "slot": "text"
      }
    },
    "shared": {
      "item": {
        "kind": "text",
        "max": 60,
        "min": 1,
        "nonblank": true,
        "required": true,
        "target": {
          "pattern": "i{i}",
          "slot": "text"
        }
      },
      "kind": "list",
      "max": 6,
      "min": 2,
      "required": true
    }
  },
  "id": "venn",
  "name": "Intersection",
  "parts": [
    {
      "pattern": "ta"
    },
    {
      "pattern": "tb"
    },
    {
      "pattern": "a-outline"
    },
    {
      "pattern": "b-outline"
    },
    {
      "pattern": "lens"
    },
    {
      "pattern": "co"
    },
    {
      "pattern": "co-line"
    },
    {
      "list": "a.items",
      "pattern": "a{i}"
    },
    {
      "list": "b.items",
      "pattern": "b{i}"
    },
    {
      "list": "shared",
      "pattern": "i{i}"
    }
  ],
  "question": "What do they share?",
  "schedule": {
    "profile": {
      "duration": 8.4,
      "steps": [
        [
          0,
          "Meet the two sets."
        ],
        [
          2.4,
          "They move closer."
        ],
        [
          4.2,
          "What they share sits in the middle."
        ],
        [
          6.2,
          "Name the intersection."
        ]
      ]
    }
  },
  "use": "To show two sets, what belongs only to each and what belongs to both."
};
export const schema: Readonly<Record<string, unknown>> = {
  "$comment": "",
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "additionalProperties": false,
  "description": "What do they share?",
  "properties": {
    "data": {
      "additionalProperties": false,
      "properties": {
        "a": {
          "additionalProperties": false,
          "properties": {
            "items": {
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
            "name": {
              "maxLength": 60,
              "minLength": 1,
              "pattern": "\\S",
              "type": "string"
            }
          },
          "required": [
            "name",
            "items"
          ],
          "type": "object"
        },
        "b": {
          "additionalProperties": false,
          "properties": {
            "items": {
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
            "name": {
              "maxLength": 60,
              "minLength": 1,
              "pattern": "\\S",
              "type": "string"
            }
          },
          "required": [
            "name",
            "items"
          ],
          "type": "object"
        },
        "name": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        },
        "shared": {
          "items": {
            "maxLength": 60,
            "minLength": 1,
            "pattern": "\\S",
            "type": "string"
          },
          "maxItems": 6,
          "minItems": 2,
          "type": "array"
        }
      },
      "required": [
        "a",
        "b",
        "shared",
        "name"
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
      "const": "venn"
    }
  },
  "required": [
    "type",
    "data",
    "say"
  ],
  "title": "Intersection",
  "type": "object"
};
