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
  "tag": "ki-scene-key-phrase",
  "whenNotToUse": "For a recap of several ideas or a term that needs a definition.",
  "whenToUse": "To write a takeaway and keep one word in focus."
};
export const descriptor: SceneDescriptor = {
  "avoid": "For a recap of several ideas or a term that needs a definition.",
  "family": "ideas-and-language",
  "fields": {
    "keyword": {
      "kind": "integer",
      "max": 59,
      "min": 0,
      "required": true,
      "target": {
        "pattern": "ph",
        "slot": "number"
      }
    },
    "phrase": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "ph",
        "slot": "text"
      }
    },
    "source": {
      "kind": "text",
      "max": 60,
      "target": {
        "pattern": "src",
        "slot": "text"
      }
    }
  },
  "id": "key-phrase",
  "name": "Key phrase",
  "parts": [
    {
      "pattern": "ph"
    },
    {
      "pattern": "ul"
    },
    {
      "pattern": "src"
    }
  ],
  "question": "What is the one idea to remember?",
  "rules": [
    {
      "code": "keyword-index",
      "kind": "word-index",
      "message": "select a word in the phrase",
      "path": "keyword",
      "source": "phrase"
    }
  ],
  "schedule": {
    "profile": {
      "duration": 6.8,
      "steps": [
        [
          0,
          "The phrase comes in with the voice."
        ],
        [
          2.6,
          "The key word gets marked and stays."
        ],
        [
          4.6,
          "That is the idea to remember."
        ]
      ]
    }
  },
  "use": "To write a takeaway and keep one word in focus."
};
export const schema: Readonly<Record<string, unknown>> = {
  "$comment": "keyword-index: data.keyword select a word in the phrase",
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "additionalProperties": false,
  "description": "What is the one idea to remember?",
  "properties": {
    "data": {
      "additionalProperties": false,
      "properties": {
        "keyword": {
          "maximum": 59,
          "minimum": 0,
          "type": "integer"
        },
        "phrase": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        },
        "source": {
          "maxLength": 60,
          "type": "string"
        }
      },
      "required": [
        "phrase",
        "keyword"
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
      "const": "key-phrase"
    }
  },
  "required": [
    "type",
    "data",
    "say"
  ],
  "title": "Key phrase",
  "type": "object"
};
