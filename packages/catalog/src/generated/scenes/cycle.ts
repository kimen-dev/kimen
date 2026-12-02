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
  "tag": "ki-scene-cycle",
  "whenNotToUse": "For a sequence that ends or for feedback between causes.",
  "whenToUse": "To show a ring of repeated stages and a metric that improves over two laps."
};
export const descriptor: SceneDescriptor = {
  "avoid": "For a sequence that ends or for feedback between causes.",
  "family": "mechanisms",
  "fields": {
    "lap": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "lap",
        "slot": "number"
      },
      "template": "{n}"
    },
    "metric": {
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
    "note": {
      "kind": "text",
      "max": 60,
      "target": {
        "pattern": "note",
        "slot": "text"
      }
    },
    "stages": {
      "item": {
        "kind": "text",
        "max": 60,
        "min": 1,
        "nonblank": true,
        "required": true,
        "target": {
          "pattern": "n{i}",
          "slot": "label"
        }
      },
      "kind": "list",
      "max": 6,
      "min": 2,
      "required": true
    },
    "value": {
      "kind": "number",
      "max": 100,
      "min": 0,
      "required": true,
      "target": {
        "pattern": "mv",
        "slot": "number"
      }
    }
  },
  "id": "cycle",
  "name": "Cycle",
  "parts": [
    {
      "list": "stages",
      "pattern": "n{i}"
    },
    {
      "pattern": "ring"
    },
    {
      "pattern": "ml"
    },
    {
      "pattern": "mv"
    },
    {
      "pattern": "lap"
    },
    {
      "pattern": "note"
    },
    {
      "pattern": "tk"
    }
  ],
  "question": "What keeps repeating, and what improves each lap?",
  "schedule": {
    "profile": {
      "duration": 10,
      "steps": [
        [
          0,
          "Four stages in a ring."
        ],
        [
          2.2,
          "The model goes round once..."
        ],
        [
          5.2,
          "...and again; each lap improves the result."
        ],
        [
          8.2,
          "The cycle repeats until the result is good enough."
        ]
      ]
    }
  },
  "use": "To show a ring of repeated stages and a metric that improves over two laps."
};
export const schema: Readonly<Record<string, unknown>> = {
  "$comment": "",
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "additionalProperties": false,
  "description": "What keeps repeating, and what improves each lap?",
  "properties": {
    "data": {
      "additionalProperties": false,
      "properties": {
        "lap": {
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
        "metric": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        },
        "note": {
          "maxLength": 60,
          "type": "string"
        },
        "stages": {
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
        "value": {
          "maximum": 100,
          "minimum": 0,
          "type": "number"
        }
      },
      "required": [
        "stages",
        "metric",
        "value",
        "lap"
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
      "const": "cycle"
    }
  },
  "required": [
    "type",
    "data",
    "say"
  ],
  "title": "Cycle",
  "type": "object"
};
