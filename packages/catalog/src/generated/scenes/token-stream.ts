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
  "tag": "ki-scene-token-stream",
  "whenNotToUse": "For an entire tool-assisted turn (agent-loop) or a definition (term).",
  "whenToUse": "To show two rounds of candidate probabilities and the picks appended to a prompt."
};
export const descriptor: SceneDescriptor = {
  "avoid": "For an entire tool-assisted turn (agent-loop) or a definition (term).",
  "family": "code-and-ai",
  "fields": {
    "first": {
      "item": {
        "fields": {
          "p": {
            "kind": "text",
            "max": 60,
            "nonblank": true,
            "pattern": {
              "code": "format",
              "message": "must be a percentage from 0% to 100%",
              "source": "^(?:100(?:\\.0+)?|[0-9]{1,2}(?:\\.[0-9]+)?)%$"
            },
            "required": true,
            "target": {
              "pattern": "av{i}",
              "slot": "text"
            }
          },
          "token": {
            "kind": "text",
            "max": 60,
            "min": 1,
            "required": true,
            "target": {
              "pattern": "al{i}",
              "slot": "text"
            }
          }
        },
        "kind": "object"
      },
      "kind": "list",
      "max": 6,
      "min": 2,
      "required": true
    },
    "note": {
      "kind": "text",
      "max": 60,
      "target": {
        "pattern": "note",
        "slot": "text"
      }
    },
    "picked": {
      "item": {
        "kind": "text",
        "max": 60,
        "min": 1,
        "required": true
      },
      "kind": "list",
      "max": 2,
      "min": 2,
      "required": true
    },
    "prompt": {
      "kind": "text",
      "max": 60,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "pr",
        "slot": "text"
      }
    },
    "second": {
      "item": {
        "fields": {
          "p": {
            "kind": "text",
            "max": 60,
            "nonblank": true,
            "pattern": {
              "code": "format",
              "message": "must be a percentage from 0% to 100%",
              "source": "^(?:100(?:\\.0+)?|[0-9]{1,2}(?:\\.[0-9]+)?)%$"
            },
            "required": true,
            "target": {
              "pattern": "bv{i}",
              "slot": "text"
            }
          },
          "token": {
            "kind": "text",
            "max": 60,
            "min": 1,
            "required": true,
            "target": {
              "pattern": "bl{i}",
              "slot": "text"
            }
          }
        },
        "kind": "object"
      },
      "kind": "list",
      "max": 6,
      "min": 2,
      "required": true
    },
    "title": {
      "kind": "text",
      "max": 60,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "nh",
        "slot": "text"
      }
    }
  },
  "id": "token-stream",
  "name": "Token by token",
  "parts": [
    {
      "pattern": "pr"
    },
    {
      "pattern": "w1"
    },
    {
      "pattern": "w2"
    },
    {
      "pattern": "nh"
    },
    {
      "pattern": "note"
    },
    {
      "list": "first",
      "pattern": "al{i}"
    },
    {
      "list": "first",
      "pattern": "ab{i}"
    },
    {
      "list": "first",
      "pattern": "av{i}"
    },
    {
      "list": "second",
      "pattern": "bl{i}"
    },
    {
      "list": "second",
      "pattern": "bb{i}"
    },
    {
      "list": "second",
      "pattern": "bv{i}"
    }
  ],
  "question": "How does a model write?",
  "rules": [
    {
      "code": "candidate-pick",
      "field": "token",
      "index": 0,
      "kind": "candidate-pick",
      "message": "must occur in the first candidate list",
      "path": "picked",
      "source": "first"
    },
    {
      "code": "duplicate-token",
      "field": "token",
      "kind": "row-unique",
      "message": "must be unique in the candidate list",
      "path": "first",
      "source": "first"
    },
    {
      "code": "probability-total",
      "field": "p",
      "kind": "percentage-total",
      "message": "must total at most 100%",
      "path": "first",
      "source": "first"
    },
    {
      "code": "candidate-pick",
      "field": "token",
      "index": 1,
      "kind": "candidate-pick",
      "message": "must occur in the second candidate list",
      "path": "picked",
      "source": "second"
    },
    {
      "code": "duplicate-token",
      "field": "token",
      "kind": "row-unique",
      "message": "must be unique in the candidate list",
      "path": "second",
      "source": "second"
    },
    {
      "code": "probability-total",
      "field": "p",
      "kind": "percentage-total",
      "message": "must total at most 100%",
      "path": "second",
      "source": "second"
    }
  ],
  "schedule": {
    "profile": {
      "duration": 8.6,
      "steps": [
        [
          0,
          "The model does not write sentences: it picks the next token."
        ],
        [
          1.8,
          "It works out the probability of each candidate..."
        ],
        [
          3.8,
          "...picks one and adds it to the text."
        ],
        [
          5.6,
          "And repeats with the new text."
        ]
      ]
    }
  },
  "use": "To show two rounds of candidate probabilities and the picks appended to a prompt."
};
export const schema: Readonly<Record<string, unknown>> = {
  "$comment": "candidate-pick: data.picked must occur in the first candidate list\nduplicate-token: data.first must be unique in the candidate list\nprobability-total: data.first must total at most 100%\ncandidate-pick: data.picked must occur in the second candidate list\nduplicate-token: data.second must be unique in the candidate list\nprobability-total: data.second must total at most 100%",
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "additionalProperties": false,
  "description": "How does a model write?\n\nRun Kimen scene validation after JSON Schema validation for these additional rules:\ncandidate-pick: data.picked must occur in the first candidate list\nduplicate-token: data.first must be unique in the candidate list\nprobability-total: data.first must total at most 100%\ncandidate-pick: data.picked must occur in the second candidate list\nduplicate-token: data.second must be unique in the candidate list\nprobability-total: data.second must total at most 100%",
  "properties": {
    "data": {
      "additionalProperties": false,
      "properties": {
        "first": {
          "items": {
            "additionalProperties": false,
            "properties": {
              "p": {
                "allOf": [
                  {
                    "pattern": "\\S"
                  },
                  {
                    "pattern": "^(?:100(?:\\.0+)?|[0-9]{1,2}(?:\\.[0-9]+)?)%$"
                  }
                ],
                "maxLength": 60,
                "type": "string"
              },
              "token": {
                "maxLength": 60,
                "minLength": 1,
                "type": "string"
              }
            },
            "required": [
              "token",
              "p"
            ],
            "type": "object"
          },
          "maxItems": 6,
          "minItems": 2,
          "type": "array"
        },
        "note": {
          "maxLength": 60,
          "type": "string"
        },
        "picked": {
          "items": {
            "maxLength": 60,
            "minLength": 1,
            "type": "string"
          },
          "maxItems": 2,
          "minItems": 2,
          "type": "array"
        },
        "prompt": {
          "maxLength": 60,
          "pattern": "\\S",
          "type": "string"
        },
        "second": {
          "items": {
            "additionalProperties": false,
            "properties": {
              "p": {
                "allOf": [
                  {
                    "pattern": "\\S"
                  },
                  {
                    "pattern": "^(?:100(?:\\.0+)?|[0-9]{1,2}(?:\\.[0-9]+)?)%$"
                  }
                ],
                "maxLength": 60,
                "type": "string"
              },
              "token": {
                "maxLength": 60,
                "minLength": 1,
                "type": "string"
              }
            },
            "required": [
              "token",
              "p"
            ],
            "type": "object"
          },
          "maxItems": 6,
          "minItems": 2,
          "type": "array"
        },
        "title": {
          "maxLength": 60,
          "pattern": "\\S",
          "type": "string"
        }
      },
      "required": [
        "prompt",
        "picked",
        "first",
        "second",
        "title"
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
      "const": "token-stream"
    }
  },
  "required": [
    "type",
    "data",
    "say"
  ],
  "title": "Token by token",
  "type": "object"
};
