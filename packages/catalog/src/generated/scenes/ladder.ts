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
  "tag": "ki-scene-ladder",
  "whenNotToUse": "For a single definition or a measured distribution.",
  "whenToUse": "To move from one case through a group of cases to a rule and return to an exception."
};
export const descriptor: SceneDescriptor = {
  "avoid": "For a single definition or a measured distribution.",
  "family": "ideas-and-language",
  "fields": {
    "case": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "onet",
        "slot": "text"
      }
    },
    "exception": {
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
    "rule": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "pt",
        "slot": "text"
      }
    },
    "rungs": {
      "item": {
        "kind": "text",
        "max": 60,
        "min": 1,
        "nonblank": true,
        "target": {
          "pattern": "rt{i}",
          "slot": "text"
        }
      },
      "kind": "list",
      "max": 3,
      "min": 3,
      "required": true
    }
  },
  "id": "ladder",
  "name": "Ladder of abstraction",
  "parts": [
    {
      "list": "rungs",
      "pattern": "rt{i}"
    },
    {
      "list": "rungs",
      "pattern": "rd{i}"
    },
    {
      "pattern": "rl"
    },
    {
      "pattern": "one"
    },
    {
      "pattern": "onet"
    },
    {
      "pattern": "p"
    },
    {
      "pattern": "pt"
    },
    {
      "pattern": "co"
    },
    {
      "pattern": "co-line"
    },
    {
      "pattern": "v0"
    },
    {
      "pattern": "v1"
    },
    {
      "pattern": "v2"
    },
    {
      "pattern": "v3"
    },
    {
      "pattern": "v4"
    },
    {
      "pattern": "v5"
    },
    {
      "pattern": "v6"
    },
    {
      "pattern": "v7"
    },
    {
      "pattern": "v8"
    },
    {
      "pattern": "v9"
    },
    {
      "pattern": "v10"
    },
    {
      "pattern": "v11"
    },
    {
      "pattern": "v12"
    },
    {
      "pattern": "v13"
    },
    {
      "pattern": "v14"
    },
    {
      "pattern": "v15"
    },
    {
      "pattern": "v16"
    },
    {
      "pattern": "v17"
    },
    {
      "pattern": "v18"
    },
    {
      "pattern": "v19"
    },
    {
      "pattern": "v20"
    },
    {
      "pattern": "v21"
    },
    {
      "pattern": "v22"
    },
    {
      "pattern": "v23"
    },
    {
      "pattern": "v24"
    },
    {
      "pattern": "v25"
    },
    {
      "pattern": "v26"
    },
    {
      "pattern": "v27"
    },
    {
      "pattern": "v28"
    },
    {
      "pattern": "v29"
    }
  ],
  "question": "How does the case relate to the rule?",
  "schedule": {
    "profile": {
      "duration": 9,
      "steps": [
        [
          0,
          "One case: this request took 120 ms."
        ],
        [
          2.2,
          "Many cases: every request in a minute."
        ],
        [
          4.6,
          "The rule: almost all take under 300 ms."
        ],
        [
          6.6,
          "And back to one case: this one took 410 ms. Worth a look."
        ]
      ]
    }
  },
  "use": "To move from one case through a group of cases to a rule and return to an exception."
};
export const schema: Readonly<Record<string, unknown>> = {
  "$comment": "",
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "additionalProperties": false,
  "description": "How does the case relate to the rule?",
  "properties": {
    "data": {
      "additionalProperties": false,
      "properties": {
        "case": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        },
        "exception": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        },
        "rule": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        },
        "rungs": {
          "items": {
            "maxLength": 60,
            "minLength": 1,
            "pattern": "\\S",
            "type": "string"
          },
          "maxItems": 3,
          "minItems": 3,
          "type": "array"
        }
      },
      "required": [
        "rungs",
        "case",
        "rule",
        "exception"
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
      "const": "ladder"
    }
  },
  "required": [
    "type",
    "data",
    "say"
  ],
  "title": "Ladder of abstraction",
  "type": "object"
};
