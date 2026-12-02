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
  "tag": "ki-scene-trend",
  "whenNotToUse": "For two observations or dated events without values.",
  "whenToUse": "To illustrate how a change in one series compares with its earlier trend."
};
export const descriptor: SceneDescriptor = {
  "avoid": "For two observations or dated events without values.",
  "family": "time-and-change",
  "fields": {
    "event": {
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
    "gap": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "gt",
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
    "x": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "lx",
        "slot": "text"
      }
    },
    "y": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "ly",
        "slot": "text"
      }
    }
  },
  "id": "trend",
  "name": "Trend",
  "parts": [
    {
      "pattern": "ax"
    },
    {
      "pattern": "lx"
    },
    {
      "pattern": "ly"
    },
    {
      "pattern": "ln"
    },
    {
      "pattern": "ref"
    },
    {
      "pattern": "co"
    },
    {
      "pattern": "co-l"
    },
    {
      "pattern": "gap"
    },
    {
      "pattern": "gt"
    },
    {
      "pattern": "note"
    },
    {
      "pattern": "d0"
    },
    {
      "pattern": "d1"
    },
    {
      "pattern": "d2"
    },
    {
      "pattern": "d3"
    },
    {
      "pattern": "d4"
    },
    {
      "pattern": "d5"
    },
    {
      "pattern": "d6"
    },
    {
      "pattern": "d7"
    },
    {
      "pattern": "d8"
    },
    {
      "pattern": "d9"
    },
    {
      "pattern": "d10"
    },
    {
      "pattern": "d11"
    }
  ],
  "question": "How does it evolve over time?",
  "schedule": {
    "profile": {
      "duration": 9.4,
      "steps": [
        [
          0,
          "Active users, week by week."
        ],
        [
          3,
          "In week 5 the new version ships..."
        ],
        [
          5,
          "...and the curve changes slope."
        ],
        [
          7,
          "The gap to the old trend is the launch’s effect."
        ]
      ]
    }
  },
  "use": "To illustrate how a change in one series compares with its earlier trend."
};
export const schema: Readonly<Record<string, unknown>> = {
  "$comment": "",
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "additionalProperties": false,
  "description": "How does it evolve over time?",
  "properties": {
    "data": {
      "additionalProperties": false,
      "properties": {
        "event": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        },
        "gap": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        },
        "note": {
          "maxLength": 60,
          "type": "string"
        },
        "x": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        },
        "y": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        }
      },
      "required": [
        "x",
        "y",
        "event",
        "gap"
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
      "const": "trend"
    }
  },
  "required": [
    "type",
    "data",
    "say"
  ],
  "title": "Trend",
  "type": "object"
};
