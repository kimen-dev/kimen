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
  "tag": "ki-scene-before-after",
  "whenNotToUse": "Use versus for different subjects or trend for changes over several moments.",
  "whenToUse": "To isolate the change to one subject between two states."
};
export const descriptor: SceneDescriptor = {
  "avoid": "Use versus for different subjects or trend for changes over several moments.",
  "family": "compare-and-compose",
  "fields": {
    "after": {
      "kind": "text",
      "max": 60,
      "min": 1,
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
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "ta",
        "slot": "label"
      }
    },
    "subject": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "bt",
        "slot": "text"
      }
    }
  },
  "id": "before-after",
  "name": "Before and after",
  "parts": [
    {
      "pattern": "ta"
    },
    {
      "pattern": "tb"
    },
    {
      "pattern": "bt"
    },
    {
      "pattern": "ph"
    },
    {
      "pattern": "tt"
    },
    {
      "pattern": "btn"
    },
    {
      "pattern": "l0"
    },
    {
      "pattern": "l1"
    },
    {
      "pattern": "l2"
    },
    {
      "pattern": "l3"
    },
    {
      "pattern": "l4"
    },
    {
      "pattern": "l5"
    }
  ],
  "question": "What changed?",
  "schedule": {
    "profile": {
      "duration": 7.8,
      "steps": [
        [
          0,
          "Before, the main button sits at the bottom, small."
        ],
        [
          2.4,
          "After, it moves up, grows and is the first thing you see."
        ],
        [
          5.2,
          "The same layout frames the change."
        ]
      ]
    }
  },
  "use": "To isolate the change to one subject between two states."
};
export const schema: Readonly<Record<string, unknown>> = {
  "$comment": "",
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "additionalProperties": false,
  "description": "What changed?",
  "properties": {
    "data": {
      "additionalProperties": false,
      "properties": {
        "after": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        },
        "before": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        },
        "subject": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        }
      },
      "required": [
        "before",
        "after",
        "subject"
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
      "const": "before-after"
    }
  },
  "required": [
    "type",
    "data",
    "say"
  ],
  "title": "Before and after",
  "type": "object"
};
