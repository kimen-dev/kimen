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
  "tag": "ki-scene-flow-volume",
  "whenNotToUse": "For ordered losses or shares of a single total.",
  "whenToUse": "To explain how measurable amounts from several sources split across destinations."
};
export const descriptor: SceneDescriptor = {
  "avoid": "For ordered losses or shares of a single total.",
  "family": "mechanisms",
  "fields": {
    "links": {
      "item": {
        "item": {
          "kind": "integer",
          "max": 1000000000,
          "min": 0
        },
        "kind": "list",
        "max": 6,
        "min": 2
      },
      "kind": "list",
      "max": 6,
      "min": 2
    },
    "note": {
      "kind": "text",
      "max": 60,
      "target": {
        "pattern": "note",
        "slot": "text"
      }
    },
    "outcomes": {
      "item": {
        "kind": "text",
        "max": 60,
        "min": 1,
        "nonblank": true,
        "required": true,
        "target": {
          "pattern": "rt{i}",
          "slot": "text"
        }
      },
      "kind": "list",
      "max": 6,
      "min": 2,
      "required": true
    },
    "sources": {
      "item": {
        "kind": "text",
        "max": 60,
        "min": 1,
        "nonblank": true,
        "required": true,
        "target": {
          "pattern": "lt{i}",
          "slot": "text"
        }
      },
      "kind": "list",
      "max": 6,
      "min": 2,
      "required": true
    }
  },
  "id": "flow-volume",
  "name": "Flow of amounts",
  "parts": [
    {
      "list": "sources",
      "pattern": "l{i}"
    },
    {
      "list": "sources",
      "pattern": "lt{i}"
    },
    {
      "list": "sources",
      "pattern": "ll{i}"
    },
    {
      "list": "outcomes",
      "pattern": "r{i}"
    },
    {
      "list": "outcomes",
      "pattern": "rt{i}"
    },
    {
      "list": "outcomes",
      "pattern": "rl{i}"
    },
    {
      "pattern": "f0-0"
    },
    {
      "pattern": "f0-1"
    },
    {
      "pattern": "f0-2"
    },
    {
      "pattern": "f0-3"
    },
    {
      "pattern": "f0-4"
    },
    {
      "pattern": "f0-5"
    },
    {
      "pattern": "f1-0"
    },
    {
      "pattern": "f1-1"
    },
    {
      "pattern": "f1-2"
    },
    {
      "pattern": "f1-3"
    },
    {
      "pattern": "f1-4"
    },
    {
      "pattern": "f1-5"
    },
    {
      "pattern": "f2-0"
    },
    {
      "pattern": "f2-1"
    },
    {
      "pattern": "f2-2"
    },
    {
      "pattern": "f2-3"
    },
    {
      "pattern": "f2-4"
    },
    {
      "pattern": "f2-5"
    },
    {
      "pattern": "f3-0"
    },
    {
      "pattern": "f3-1"
    },
    {
      "pattern": "f3-2"
    },
    {
      "pattern": "f3-3"
    },
    {
      "pattern": "f3-4"
    },
    {
      "pattern": "f3-5"
    },
    {
      "pattern": "f4-0"
    },
    {
      "pattern": "f4-1"
    },
    {
      "pattern": "f4-2"
    },
    {
      "pattern": "f4-3"
    },
    {
      "pattern": "f4-4"
    },
    {
      "pattern": "f4-5"
    },
    {
      "pattern": "f5-0"
    },
    {
      "pattern": "f5-1"
    },
    {
      "pattern": "f5-2"
    },
    {
      "pattern": "f5-3"
    },
    {
      "pattern": "f5-4"
    },
    {
      "pattern": "f5-5"
    },
    {
      "pattern": "note"
    }
  ],
  "question": "Where does it come from and where does it go?",
  "rules": [
    {
      "code": "flow-allocation",
      "destination": "outcomes",
      "example": {
        "destinations": [
          120,
          880
        ],
        "sources": [
          500,
          300,
          200
        ]
      },
      "kind": "conserved-flow",
      "message": "must specify the amounts sent from each source to each destination",
      "path": "links",
      "source": "sources"
    }
  ],
  "schedule": {
    "profile": {
      "duration": 8.6,
      "steps": [
        [
          0,
          "A thousand visits arrive by three paths."
        ],
        [
          2,
          "Each band carries its amount: thickness is the number."
        ],
        [
          4.4,
          "Most leave: 880 of 1,000."
        ],
        [
          6.2,
          "Only 120 buy, mostly arriving from search."
        ]
      ]
    }
  },
  "use": "To explain how measurable amounts from several sources split across destinations."
};
export const schema: Readonly<Record<string, unknown>> = {
  "$comment": "flow-allocation: data.links must specify the amounts sent from each source to each destination",
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "additionalProperties": false,
  "description": "Where does it come from and where does it go?",
  "properties": {
    "data": {
      "additionalProperties": false,
      "properties": {
        "links": {
          "items": {
            "items": {
              "maximum": 1000000000,
              "minimum": 0,
              "type": "integer"
            },
            "maxItems": 6,
            "minItems": 2,
            "type": "array"
          },
          "maxItems": 6,
          "minItems": 2,
          "type": "array"
        },
        "note": {
          "maxLength": 60,
          "type": "string"
        },
        "outcomes": {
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
        "sources": {
          "items": {
            "maxLength": 60,
            "minLength": 1,
            "pattern": "\\S",
            "type": "string"
          },
          "maxItems": 6,
          "minItems": 2,
          "type": "array"
        }
      },
      "required": [
        "sources",
        "outcomes"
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
      "const": "flow-volume"
    }
  },
  "required": [
    "type",
    "data",
    "say"
  ],
  "title": "Flow of amounts",
  "type": "object"
};
