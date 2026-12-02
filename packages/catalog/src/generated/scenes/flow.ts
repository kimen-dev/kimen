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
  "tag": "ki-scene-flow",
  "whenNotToUse": "For a sequence with no decisions or a system with several states.",
  "whenToUse": "To show one yes/no decision, a path forward, and a correction that returns to the start."
};
export const descriptor: SceneDescriptor = {
  "avoid": "For a sequence with no decisions or a system with several states.",
  "family": "mechanisms",
  "fields": {
    "decision": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "d",
        "slot": "label"
      }
    },
    "fix": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "c",
        "slot": "label"
      }
    },
    "noLabel": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "no",
        "slot": "text"
      }
    },
    "start": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "o",
        "slot": "label"
      }
    },
    "yes": {
      "item": {
        "kind": "text",
        "max": 60,
        "min": 1,
        "nonblank": true,
        "required": true
      },
      "kind": "list",
      "max": 6,
      "min": 2,
      "required": true
    },
    "yesLabel": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "ys",
        "slot": "text"
      }
    }
  },
  "id": "flow",
  "name": "Flow with decisions",
  "parts": [
    {
      "pattern": "o"
    },
    {
      "pattern": "d"
    },
    {
      "pattern": "r"
    },
    {
      "pattern": "f"
    },
    {
      "pattern": "c"
    },
    {
      "pattern": "a1"
    },
    {
      "pattern": "a2"
    },
    {
      "pattern": "a3"
    },
    {
      "pattern": "a4"
    },
    {
      "pattern": "a5"
    },
    {
      "pattern": "ys"
    },
    {
      "pattern": "no"
    },
    {
      "pattern": "p1"
    },
    {
      "pattern": "pn"
    },
    {
      "pattern": "py"
    },
    {
      "pattern": "tk"
    },
    {
      "list": "yes",
      "offset": -2,
      "pattern": "y{i}"
    },
    {
      "list": "yes",
      "offset": -2,
      "pattern": "ya{i}"
    }
  ],
  "question": "What happens in each case?",
  "schedule": {
    "profile": {
      "duration": 9.4,
      "steps": [
        [
          0,
          "A flow with one decision."
        ],
        [
          2.2,
          "The pull request reaches the decision: do the tests pass?"
        ],
        [
          4,
          "If not, it gets fixed and starts again."
        ],
        [
          6.6,
          "When they pass, it goes to review and gets merged."
        ]
      ]
    }
  },
  "use": "To show one yes/no decision, a path forward, and a correction that returns to the start."
};
export const schema: Readonly<Record<string, unknown>> = {
  "$comment": "",
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "additionalProperties": false,
  "description": "What happens in each case?",
  "properties": {
    "data": {
      "additionalProperties": false,
      "properties": {
        "decision": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        },
        "fix": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        },
        "noLabel": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        },
        "start": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        },
        "yes": {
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
        "yesLabel": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        }
      },
      "required": [
        "start",
        "decision",
        "yes",
        "fix",
        "yesLabel",
        "noLabel"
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
      "const": "flow"
    }
  },
  "required": [
    "type",
    "data",
    "say"
  ],
  "title": "Flow with decisions",
  "type": "object"
};
