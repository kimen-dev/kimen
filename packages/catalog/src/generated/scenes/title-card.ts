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
  "tag": "ki-scene-title-card",
  "whenNotToUse": "For content that needs an explanation.",
  "whenToUse": "To open a chapter with a number, kicker and two-line title."
};
export const descriptor: SceneDescriptor = {
  "avoid": "For content that needs an explanation.",
  "family": "video-pieces",
  "fields": {
    "kicker": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "k",
        "slot": "text"
      }
    },
    "number": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "n",
        "slot": "text"
      }
    },
    "title": {
      "item": {
        "kind": "text",
        "max": 60,
        "min": 1,
        "nonblank": true,
        "required": true
      },
      "kind": "list",
      "max": 2,
      "min": 2,
      "required": true
    }
  },
  "id": "title-card",
  "name": "Chapter card",
  "parts": [
    {
      "pattern": "n"
    },
    {
      "pattern": "k"
    },
    {
      "pattern": "t1"
    },
    {
      "pattern": "t2"
    },
    {
      "pattern": "r"
    }
  ],
  "question": "Where are we in the video?",
  "schedule": {
    "profile": {
      "duration": 6,
      "steps": [
        [
          0,
          "The chapter number comes in..."
        ],
        [
          1.6,
          "...the title writes itself..."
        ],
        [
          3.6,
          "...and a line closes the card."
        ]
      ]
    }
  },
  "use": "To open a chapter with a number, kicker and two-line title."
};
export const schema: Readonly<Record<string, unknown>> = {
  "$comment": "",
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "additionalProperties": false,
  "description": "Where are we in the video?",
  "properties": {
    "data": {
      "additionalProperties": false,
      "properties": {
        "kicker": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        },
        "number": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        },
        "title": {
          "items": {
            "maxLength": 60,
            "minLength": 1,
            "pattern": "\\S",
            "type": "string"
          },
          "maxItems": 2,
          "minItems": 2,
          "type": "array"
        }
      },
      "required": [
        "number",
        "kicker",
        "title"
      ],
      "type": "object"
    },
    "say": {
      "items": {
        "maxLength": 280,
        "pattern": "\\S",
        "type": "string"
      },
      "maxItems": 3,
      "minItems": 3,
      "type": "array"
    },
    "type": {
      "const": "title-card"
    }
  },
  "required": [
    "type",
    "data",
    "say"
  ],
  "title": "Chapter card",
  "type": "object"
};
