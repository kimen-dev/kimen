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
  "tag": "ki-scene-cutaway",
  "whenNotToUse": "For visible parts (Anatomy) or layers that carry a request (Stack).",
  "whenToUse": "To open an object and reveal its hidden wrappers and innermost value."
};
export const descriptor: SceneDescriptor = {
  "avoid": "For visible parts (Anatomy) or layers that carry a request (Stack).",
  "family": "things-and-quantities",
  "fields": {
    "face": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "facet",
        "slot": "text"
      }
    },
    "inner": {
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
    "outside": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "tag",
        "slot": "text"
      }
    },
    "side": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "st",
        "slot": "label"
      }
    }
  },
  "id": "cutaway",
  "name": "Cutaway",
  "parts": [
    {
      "pattern": "tag"
    },
    {
      "pattern": "facet"
    },
    {
      "pattern": "face"
    },
    {
      "pattern": "shell"
    },
    {
      "pattern": "slv"
    },
    {
      "pattern": "st"
    },
    {
      "pattern": "sr"
    },
    {
      "pattern": "bt"
    },
    {
      "pattern": "sl"
    },
    {
      "pattern": "in0"
    },
    {
      "pattern": "in1"
    },
    {
      "pattern": "srt"
    },
    {
      "pattern": "btt"
    },
    {
      "pattern": "slt"
    },
    {
      "pattern": "inner0"
    },
    {
      "pattern": "inner1"
    }
  ],
  "question": "What is inside, under the surface?",
  "schedule": {
    "profile": {
      "duration": 9,
      "steps": [
        [
          0,
          "From outside, a button: Save."
        ],
        [
          2.2,
          "Cut the casing open and what you cannot see appears."
        ],
        [
          4.4,
          "The shadow root keeps its styles apart from the page."
        ],
        [
          6.4,
          "The slot takes your text, and part lets you style it from outside."
        ]
      ]
    }
  },
  "use": "To open an object and reveal its hidden wrappers and innermost value."
};
export const schema: Readonly<Record<string, unknown>> = {
  "$comment": "",
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "additionalProperties": false,
  "description": "What is inside, under the surface?",
  "properties": {
    "data": {
      "additionalProperties": false,
      "properties": {
        "face": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        },
        "inner": {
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
        "outside": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        },
        "side": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        }
      },
      "required": [
        "outside",
        "face",
        "inner",
        "side"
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
      "const": "cutaway"
    }
  },
  "required": [
    "type",
    "data",
    "say"
  ],
  "title": "Cutaway",
  "type": "object"
};
