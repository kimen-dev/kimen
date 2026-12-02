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
  "tag": "ki-scene-what-if",
  "whenNotToUse": "For measured history or a qualitative cause chain.",
  "whenToUse": "To model an input change that crosses a limit, followed by an intervention."
};
export const descriptor: SceneDescriptor = {
  "avoid": "For measured history or a qualitative cause chain.",
  "family": "mechanisms",
  "fields": {
    "input": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "tl",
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
    "outputs": {
      "item": {
        "fields": {
          "label": {
            "kind": "text",
            "max": 60,
            "min": 1,
            "nonblank": true,
            "required": true
          },
          "limit": {
            "kind": "text",
            "max": 60,
            "min": 1,
            "nonblank": true,
            "required": true
          },
          "value": {
            "kind": "number",
            "max": 100,
            "min": 0,
            "required": true
          }
        },
        "kind": "object"
      },
      "kind": "list",
      "max": 2,
      "min": 2,
      "required": true
    },
    "ticks": {
      "item": {
        "kind": "text",
        "max": 60,
        "min": 1,
        "nonblank": true,
        "required": true,
        "target": {
          "pattern": "k{i}",
          "slot": "text"
        }
      },
      "kind": "list",
      "max": 3,
      "min": 3,
      "required": true
    }
  },
  "id": "what-if",
  "name": "What if",
  "parts": [
    {
      "pattern": "tl"
    },
    {
      "pattern": "tv"
    },
    {
      "pattern": "trk"
    },
    {
      "pattern": "kn"
    },
    {
      "pattern": "note"
    },
    {
      "pattern": "tr1-outline"
    },
    {
      "pattern": "warning"
    },
    {
      "list": "ticks",
      "pattern": "k{i}"
    },
    {
      "pattern": "pl1"
    },
    {
      "pattern": "tr1"
    },
    {
      "pattern": "bar1"
    },
    {
      "pattern": "lim1"
    },
    {
      "pattern": "nv1"
    },
    {
      "pattern": "ll1"
    },
    {
      "pattern": "pl2"
    },
    {
      "pattern": "tr2"
    },
    {
      "pattern": "bar2"
    },
    {
      "pattern": "lim2"
    },
    {
      "pattern": "nv2"
    },
    {
      "pattern": "ll2"
    }
  ],
  "question": "What would happen if...?",
  "rules": [
    {
      "code": "percent-crossing",
      "kind": "percent-crossing",
      "message": "must start at or below its limit when halved and finish above it",
      "path": "outputs",
      "source": "outputs"
    }
  ],
  "schedule": {
    "profile": {
      "duration": 9.4,
      "steps": [
        [
          0,
          "A simple model: traffic sets CPU use."
        ],
        [
          2.6,
          "If traffic doubles..."
        ],
        [
          4.8,
          "...use goes over the limit."
        ],
        [
          6.6,
          "With one more server, it is back to 60%."
        ]
      ]
    }
  },
  "use": "To model an input change that crosses a limit, followed by an intervention."
};
export const schema: Readonly<Record<string, unknown>> = {
  "$comment": "percent-crossing: data.outputs must start at or below its limit when halved and finish above it",
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "additionalProperties": false,
  "description": "What would happen if...?",
  "properties": {
    "data": {
      "additionalProperties": false,
      "properties": {
        "input": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        },
        "note": {
          "maxLength": 60,
          "type": "string"
        },
        "outputs": {
          "items": {
            "additionalProperties": false,
            "properties": {
              "label": {
                "maxLength": 60,
                "minLength": 1,
                "pattern": "\\S",
                "type": "string"
              },
              "limit": {
                "maxLength": 60,
                "minLength": 1,
                "pattern": "\\S",
                "type": "string"
              },
              "value": {
                "maximum": 100,
                "minimum": 0,
                "type": "number"
              }
            },
            "required": [
              "label",
              "limit",
              "value"
            ],
            "type": "object"
          },
          "maxItems": 2,
          "minItems": 2,
          "type": "array"
        },
        "ticks": {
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
        "input",
        "ticks",
        "outputs"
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
      "const": "what-if"
    }
  },
  "required": [
    "type",
    "data",
    "say"
  ],
  "title": "What if",
  "type": "object"
};
