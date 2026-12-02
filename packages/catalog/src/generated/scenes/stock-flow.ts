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
  "tag": "ki-scene-stock-flow",
  "whenNotToUse": "For an ordered process or an amount with no rates.",
  "whenToUse": "To explain a stock that rises and then drains as its inflow and outflow change."
};
export const descriptor: SceneDescriptor = {
  "avoid": "For an ordered process or an amount with no rates.",
  "family": "mechanisms",
  "fields": {
    "inflow": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "il",
        "slot": "text"
      }
    },
    "level": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "q",
        "slot": "number"
      },
      "template": "{n}"
    },
    "outflow": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "ol",
        "slot": "text"
      }
    },
    "outflowAfter": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "ol2",
        "slot": "text"
      }
    }
  },
  "id": "stock-flow",
  "name": "Stock and flow",
  "parts": [
    {
      "pattern": "in"
    },
    {
      "pattern": "out"
    },
    {
      "pattern": "tank"
    },
    {
      "pattern": "lvl"
    },
    {
      "pattern": "il"
    },
    {
      "pattern": "ol"
    },
    {
      "pattern": "ol2"
    },
    {
      "pattern": "q"
    },
    {
      "pattern": "increase"
    },
    {
      "pattern": "decrease"
    }
  ],
  "question": "Why does it pile up or drain?",
  "rules": [
    {
      "before": "outflow",
      "code": "stock-balance",
      "kind": "stock-balance",
      "message": "must exceed the inflow, with the initial outflow below the inflow",
      "path": "outflowAfter",
      "source": "inflow"
    }
  ],
  "schedule": {
    "profile": {
      "duration": 8.2,
      "steps": [
        [
          0,
          "A queue is a stock: requests come in and leave served."
        ],
        [
          2.4,
          "If more come in than go out, the queue grows."
        ],
        [
          5.2,
          "With more capacity going out, it drains."
        ]
      ]
    }
  },
  "use": "To explain a stock that rises and then drains as its inflow and outflow change."
};
export const schema: Readonly<Record<string, unknown>> = {
  "$comment": "stock-balance: data.outflowAfter must exceed the inflow, with the initial outflow below the inflow",
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "additionalProperties": false,
  "description": "Why does it pile up or drain?",
  "properties": {
    "data": {
      "additionalProperties": false,
      "properties": {
        "inflow": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        },
        "level": {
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
        "outflow": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        },
        "outflowAfter": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        }
      },
      "required": [
        "inflow",
        "outflow",
        "outflowAfter",
        "level"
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
      "const": "stock-flow"
    }
  },
  "required": [
    "type",
    "data",
    "say"
  ],
  "title": "Stock and flow",
  "type": "object"
};
