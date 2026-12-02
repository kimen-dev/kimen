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
  "tag": "ki-scene-code-morph",
  "whenNotToUse": "For unrelated snippets (versus) or execution (trace).",
  "whenToUse": "To show a code change where shared fragments move and additions appear."
};
export const descriptor: SceneDescriptor = {
  "avoid": "For unrelated snippets (versus) or execution (trace).",
  "family": "ideas-and-language",
  "fields": {
    "added": {
      "item": {
        "kind": "text",
        "max": 60,
        "nonblank": true,
        "required": true
      },
      "kind": "list",
      "max": 6,
      "min": 2,
      "required": true
    },
    "after": {
      "kind": "text",
      "max": 60,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "tb",
        "slot": "label"
      }
    },
    "before": {
      "kind": "text",
      "max": 60,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "ta",
        "slot": "label"
      }
    },
    "tokens": {
      "item": {
        "kind": "text",
        "max": 60,
        "nonblank": true,
        "required": true
      },
      "kind": "list",
      "max": 6,
      "min": 2,
      "required": true
    }
  },
  "id": "code-morph",
  "name": "Code and formula",
  "parts": [
    {
      "pattern": "ta"
    },
    {
      "pattern": "tb"
    },
    {
      "pattern": "pn"
    },
    {
      "pattern": "a"
    },
    {
      "pattern": "b"
    },
    {
      "pattern": "c"
    },
    {
      "pattern": "d"
    },
    {
      "pattern": "e"
    },
    {
      "pattern": "f"
    },
    {
      "pattern": "n1"
    },
    {
      "pattern": "n2"
    },
    {
      "pattern": "n3"
    },
    {
      "pattern": "n4"
    },
    {
      "pattern": "n5"
    },
    {
      "pattern": "n6"
    }
  ],
  "question": "What changed in the code, and why?",
  "schedule": {
    "profile": {
      "duration": 8.6,
      "steps": [
        [
          0,
          "Before: the 1.21 is hidden inside the function."
        ],
        [
          2.4,
          "What is shared moves to its new place..."
        ],
        [
          4.4,
          "...and the new part comes in: a named constant."
        ],
        [
          6.4,
          "Same result, easier to read and to change."
        ]
      ]
    }
  },
  "use": "To show a code change where shared fragments move and additions appear."
};
export const schema: Readonly<Record<string, unknown>> = {
  "$comment": "",
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "additionalProperties": false,
  "description": "What changed in the code, and why?",
  "properties": {
    "data": {
      "additionalProperties": false,
      "properties": {
        "added": {
          "items": {
            "maxLength": 60,
            "pattern": "\\S",
            "type": "string"
          },
          "maxItems": 6,
          "minItems": 2,
          "type": "array"
        },
        "after": {
          "maxLength": 60,
          "pattern": "\\S",
          "type": "string"
        },
        "before": {
          "maxLength": 60,
          "pattern": "\\S",
          "type": "string"
        },
        "tokens": {
          "items": {
            "maxLength": 60,
            "pattern": "\\S",
            "type": "string"
          },
          "maxItems": 6,
          "minItems": 2,
          "type": "array"
        }
      },
      "required": [
        "before",
        "after",
        "tokens",
        "added"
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
      "const": "code-morph"
    }
  },
  "required": [
    "type",
    "data",
    "say"
  ],
  "title": "Code and formula",
  "type": "object"
};
