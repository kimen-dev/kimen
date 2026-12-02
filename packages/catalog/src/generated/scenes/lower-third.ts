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
  "tag": "ki-scene-lower-third",
  "whenNotToUse": "For explaining a subject or opening a new chapter.",
  "whenToUse": "To introduce a speaker or a place with a name and a role or context."
};
export const descriptor: SceneDescriptor = {
  "avoid": "For explaining a subject or opening a new chapter.",
  "family": "video-pieces",
  "fields": {
    "name": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "nt",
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
    "role": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "rt",
        "slot": "text"
      }
    }
  },
  "id": "lower-third",
  "name": "Lower third",
  "parts": [
    {
      "pattern": "backdrop"
    },
    {
      "pattern": "speaker"
    },
    {
      "pattern": "bar"
    },
    {
      "pattern": "nb"
    },
    {
      "pattern": "nt"
    },
    {
      "pattern": "rb"
    },
    {
      "pattern": "rt"
    },
    {
      "pattern": "note"
    }
  ],
  "question": "Who is speaking?",
  "schedule": {
    "profile": {
      "duration": 7.4,
      "steps": [
        [
          0,
          "Someone speaks to camera."
        ],
        [
          1.6,
          "The lower third comes in: who she is..."
        ],
        [
          3.2,
          "...and what she does."
        ],
        [
          5.8,
          "It is read, and it goes."
        ]
      ]
    }
  },
  "use": "To introduce a speaker or a place with a name and a role or context."
};
export const schema: Readonly<Record<string, unknown>> = {
  "$comment": "",
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "additionalProperties": false,
  "description": "Who is speaking?",
  "properties": {
    "data": {
      "additionalProperties": false,
      "properties": {
        "name": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        },
        "note": {
          "maxLength": 60,
          "type": "string"
        },
        "role": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        }
      },
      "required": [
        "name",
        "role"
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
      "const": "lower-third"
    }
  },
  "required": [
    "type",
    "data",
    "say"
  ],
  "title": "Lower third",
  "type": "object"
};
