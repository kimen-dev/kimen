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
  "tag": "ki-scene-question-answer",
  "whenNotToUse": "For a term definition or a misconception that needs correcting.",
  "whenToUse": "To ask a question and give the viewer time to think before the answer."
};
export const descriptor: SceneDescriptor = {
  "avoid": "For a term definition or a misconception that needs correcting.",
  "family": "ideas-and-language",
  "fields": {
    "answer": {
      "item": {
        "kind": "text",
        "max": 60,
        "min": 1,
        "nonblank": true
      },
      "kind": "list",
      "max": 2,
      "min": 2,
      "required": true
    },
    "pause": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "pz",
        "slot": "text"
      }
    },
    "question": {
      "item": {
        "kind": "text",
        "max": 60,
        "min": 1,
        "nonblank": true
      },
      "kind": "list",
      "max": 2,
      "min": 2,
      "required": true
    }
  },
  "id": "question-answer",
  "name": "Question and answer",
  "parts": [
    {
      "pattern": "f"
    },
    {
      "pattern": "f1"
    },
    {
      "pattern": "f2"
    },
    {
      "pattern": "b"
    },
    {
      "pattern": "b1"
    },
    {
      "pattern": "b2"
    },
    {
      "pattern": "bar"
    },
    {
      "pattern": "pz"
    }
  ],
  "question": "What is the answer to this question?",
  "schedule": {
    "profile": {
      "duration": 7.4,
      "steps": [
        [
          0,
          "A question..."
        ],
        [
          2,
          "...a moment to think..."
        ],
        [
          4.8,
          "...and the answer: they weigh the same."
        ]
      ]
    }
  },
  "use": "To ask a question and give the viewer time to think before the answer."
};
export const schema: Readonly<Record<string, unknown>> = {
  "$comment": "",
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "additionalProperties": false,
  "description": "What is the answer to this question?",
  "properties": {
    "data": {
      "additionalProperties": false,
      "properties": {
        "answer": {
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
        "pause": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        },
        "question": {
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
        "question",
        "answer",
        "pause"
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
      "const": "question-answer"
    }
  },
  "required": [
    "type",
    "data",
    "say"
  ],
  "title": "Question and answer",
  "type": "object"
};
