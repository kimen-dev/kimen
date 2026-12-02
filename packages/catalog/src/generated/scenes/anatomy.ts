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
  "tag": "ki-scene-anatomy",
  "whenNotToUse": "For steps in time (Process) or dependent layers (Stack).",
  "whenToUse": "To name the visible regions of an object such as a request, card or document."
};
export const descriptor: SceneDescriptor = {
  "avoid": "For steps in time (Process) or dependent layers (Stack).",
  "family": "things-and-quantities",
  "fields": {
    "block": {
      "item": {
        "kind": "text",
        "max": 60,
        "min": 1,
        "nonblank": true
      },
      "kind": "list",
      "max": 6,
      "min": 2,
      "required": true
    },
    "body": {
      "item": {
        "kind": "text",
        "max": 60,
        "min": 1,
        "nonblank": true
      },
      "kind": "list",
      "max": 6,
      "min": 2,
      "required": true
    },
    "chips": {
      "item": {
        "kind": "text",
        "max": 60,
        "min": 1,
        "nonblank": true
      },
      "kind": "list",
      "max": 2,
      "min": 2,
      "required": true
    },
    "parts": {
      "item": {
        "kind": "text",
        "max": 60,
        "min": 1,
        "nonblank": true
      },
      "kind": "list",
      "max": 4,
      "min": 4,
      "required": true
    }
  },
  "id": "anatomy",
  "name": "Anatomy",
  "parts": [
    {
      "pattern": "card"
    },
    {
      "pattern": "m"
    },
    {
      "pattern": "r"
    },
    {
      "pattern": "h"
    },
    {
      "pattern": "b"
    },
    {
      "pattern": "cm"
    },
    {
      "pattern": "cm-line"
    },
    {
      "pattern": "cr"
    },
    {
      "pattern": "cr-line"
    },
    {
      "pattern": "ch"
    },
    {
      "pattern": "ch-line"
    },
    {
      "pattern": "cb"
    },
    {
      "pattern": "cb-line"
    },
    {
      "pattern": "h1"
    },
    {
      "pattern": "b1"
    },
    {
      "pattern": "h2"
    },
    {
      "pattern": "b2"
    },
    {
      "pattern": "h3"
    },
    {
      "pattern": "b3"
    },
    {
      "pattern": "h4"
    },
    {
      "pattern": "b4"
    },
    {
      "pattern": "h5"
    },
    {
      "pattern": "b5"
    },
    {
      "pattern": "h6"
    },
    {
      "pattern": "b6"
    }
  ],
  "question": "What is it made of, part by part?",
  "schedule": {
    "profile": {
      "duration": 10.8,
      "steps": [
        [
          0,
          "An HTTP request has four parts."
        ],
        [
          1.8,
          "The method says what you want to do."
        ],
        [
          3.6,
          "The path, which resource it acts on."
        ],
        [
          5.4,
          "Headers carry context: who you are and how you talk."
        ],
        [
          7.2,
          "The body carries the data."
        ],
        [
          9,
          "Together they make the whole request."
        ]
      ]
    }
  },
  "use": "To name the visible regions of an object such as a request, card or document."
};
export const schema: Readonly<Record<string, unknown>> = {
  "$comment": "",
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "additionalProperties": false,
  "description": "What is it made of, part by part?",
  "properties": {
    "data": {
      "additionalProperties": false,
      "properties": {
        "block": {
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
        "body": {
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
        "chips": {
          "items": {
            "maxLength": 60,
            "minLength": 1,
            "pattern": "\\S",
            "type": "string"
          },
          "maxItems": 2,
          "minItems": 2,
          "type": "array"
        },
        "parts": {
          "items": {
            "maxLength": 60,
            "minLength": 1,
            "pattern": "\\S",
            "type": "string"
          },
          "maxItems": 4,
          "minItems": 4,
          "type": "array"
        }
      },
      "required": [
        "parts",
        "chips",
        "block",
        "body"
      ],
      "type": "object"
    },
    "say": {
      "items": {
        "maxLength": 280,
        "pattern": "\\S",
        "type": "string"
      },
      "maxItems": 6,
      "minItems": 6,
      "type": "array"
    },
    "type": {
      "const": "anatomy"
    }
  },
  "required": [
    "type",
    "data",
    "say"
  ],
  "title": "Anatomy",
  "type": "object"
};
