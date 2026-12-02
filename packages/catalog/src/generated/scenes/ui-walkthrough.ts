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
  "tag": "ki-scene-ui-walkthrough",
  "whenNotToUse": "For an exact screen recording or a procedure without an interface.",
  "whenToUse": "To show a cursor opening a destination and switching on a setting in a simplified interface."
};
export const descriptor: SceneDescriptor = {
  "avoid": "For an exact screen recording or a procedure without an interface.",
  "family": "video-pieces",
  "fields": {
    "done": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "ok",
        "slot": "text"
      }
    },
    "menu": {
      "item": {
        "kind": "text",
        "max": 60,
        "min": 1,
        "nonblank": true,
        "required": true,
        "target": {
          "pattern": "m{i}",
          "slot": "text"
        }
      },
      "kind": "list",
      "max": 3,
      "min": 3,
      "required": true
    },
    "screens": {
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
    },
    "setting": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "row",
        "slot": "text"
      }
    }
  },
  "id": "ui-walkthrough",
  "name": "UI walkthrough",
  "parts": [
    {
      "list": "menu",
      "pattern": "m{i}"
    },
    {
      "pattern": "win"
    },
    {
      "pattern": "sel"
    },
    {
      "pattern": "h1"
    },
    {
      "pattern": "h2"
    },
    {
      "pattern": "row"
    },
    {
      "pattern": "ok"
    },
    {
      "pattern": "trk"
    },
    {
      "pattern": "kn"
    },
    {
      "pattern": "cur"
    }
  ],
  "question": "How do I do it in the interface?",
  "schedule": {
    "profile": {
      "duration": 8.6,
      "steps": [
        [
          0,
          "An app: we want to turn on dark mode."
        ],
        [
          1.6,
          "First, open Settings."
        ],
        [
          3.8,
          "Then, flip the switch."
        ],
        [
          6.2,
          "Done: dark mode is on."
        ]
      ]
    }
  },
  "use": "To show a cursor opening a destination and switching on a setting in a simplified interface."
};
export const schema: Readonly<Record<string, unknown>> = {
  "$comment": "",
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "additionalProperties": false,
  "description": "How do I do it in the interface?",
  "properties": {
    "data": {
      "additionalProperties": false,
      "properties": {
        "done": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        },
        "menu": {
          "items": {
            "maxLength": 60,
            "minLength": 1,
            "pattern": "\\S",
            "type": "string"
          },
          "maxItems": 3,
          "minItems": 3,
          "type": "array"
        },
        "screens": {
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
        "setting": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        }
      },
      "required": [
        "menu",
        "screens",
        "setting",
        "done"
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
      "const": "ui-walkthrough"
    }
  },
  "required": [
    "type",
    "data",
    "say"
  ],
  "title": "UI walkthrough",
  "type": "object"
};
