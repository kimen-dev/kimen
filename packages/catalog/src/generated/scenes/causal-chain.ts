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
  "tag": "ki-scene-causal-chain",
  "whenNotToUse": "For an ordered procedure or a ring of repeated stages.",
  "whenToUse": "To explain signed causal relationships and reinforcing or balancing feedback."
};
export const descriptor: SceneDescriptor = {
  "avoid": "For an ordered procedure or a ring of repeated stages.",
  "family": "mechanisms",
  "fields": {
    "causes": {
      "item": {
        "kind": "text",
        "max": 60,
        "min": 1,
        "nonblank": true,
        "required": true,
        "target": {
          "pattern": "n{i}",
          "slot": "label"
        }
      },
      "kind": "list",
      "max": 6,
      "min": 2,
      "required": true
    },
    "feedback": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "rt",
        "slot": "label"
      }
    },
    "links": {
      "item": {
        "enum": [
          "+",
          "−"
        ],
        "kind": "text",
        "target": {
          "pattern": "p{i}",
          "slot": "text"
        }
      },
      "kind": "list",
      "max": 5,
      "min": 1,
      "required": true
    },
    "loop": {
      "enum": [
        "R",
        "B"
      ],
      "kind": "text",
      "required": true,
      "target": {
        "pattern": "r",
        "slot": "label"
      }
    },
    "loopLabel": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "rt-label",
        "slot": "text"
      }
    }
  },
  "id": "causal-chain",
  "name": "Cause and effect",
  "parts": [
    {
      "list": "causes",
      "pattern": "n{i}"
    },
    {
      "list": "causes",
      "offset": -1,
      "pattern": "a{i}"
    },
    {
      "list": "links",
      "pattern": "p{i}"
    },
    {
      "pattern": "rt"
    },
    {
      "pattern": "l1"
    },
    {
      "pattern": "l2"
    },
    {
      "pattern": "r"
    },
    {
      "pattern": "rt-label"
    },
    {
      "pattern": "lp"
    },
    {
      "pattern": "feedback-0"
    },
    {
      "pattern": "feedback-1"
    },
    {
      "pattern": "feedback-2"
    },
    {
      "pattern": "feedback-3"
    },
    {
      "pattern": "feedback-4"
    }
  ],
  "question": "Why does it happen?",
  "rules": [
    {
      "code": "link-count",
      "kind": "list-length-offset",
      "message": "needs one sign between each pair of causes",
      "offset": -1,
      "path": "links",
      "source": "causes"
    }
  ],
  "schedule": {
    "profile": {
      "duration": 10.4,
      "steps": [
        [
          0,
          "A chain of causes."
        ],
        [
          2.2,
          "More users make more requests, which fill the queue..."
        ],
        [
          5,
          "...and latency goes up."
        ],
        [
          7.4,
          "If users retry, the effect feeds itself: it is a loop."
        ]
      ]
    }
  },
  "use": "To explain signed causal relationships and reinforcing or balancing feedback."
};
export const schema: Readonly<Record<string, unknown>> = {
  "$comment": "",
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "additionalProperties": false,
  "allOf": [
    {
      "oneOf": [
        {
          "properties": {
            "data": {
              "properties": {
                "causes": {
                  "maxItems": 2,
                  "minItems": 2
                },
                "links": {
                  "maxItems": 1,
                  "minItems": 1
                }
              }
            }
          }
        },
        {
          "properties": {
            "data": {
              "properties": {
                "causes": {
                  "maxItems": 3,
                  "minItems": 3
                },
                "links": {
                  "maxItems": 2,
                  "minItems": 2
                }
              }
            }
          }
        },
        {
          "properties": {
            "data": {
              "properties": {
                "causes": {
                  "maxItems": 4,
                  "minItems": 4
                },
                "links": {
                  "maxItems": 3,
                  "minItems": 3
                }
              }
            }
          }
        },
        {
          "properties": {
            "data": {
              "properties": {
                "causes": {
                  "maxItems": 5,
                  "minItems": 5
                },
                "links": {
                  "maxItems": 4,
                  "minItems": 4
                }
              }
            }
          }
        },
        {
          "properties": {
            "data": {
              "properties": {
                "causes": {
                  "maxItems": 6,
                  "minItems": 6
                },
                "links": {
                  "maxItems": 5,
                  "minItems": 5
                }
              }
            }
          }
        }
      ]
    }
  ],
  "description": "Why does it happen?",
  "properties": {
    "data": {
      "additionalProperties": false,
      "properties": {
        "causes": {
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
        "feedback": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        },
        "links": {
          "items": {
            "enum": [
              "+",
              "−"
            ],
            "type": "string"
          },
          "maxItems": 5,
          "minItems": 1,
          "type": "array"
        },
        "loop": {
          "enum": [
            "R",
            "B"
          ],
          "type": "string"
        },
        "loopLabel": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        }
      },
      "required": [
        "causes",
        "links",
        "feedback",
        "loop",
        "loopLabel"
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
      "const": "causal-chain"
    }
  },
  "required": [
    "type",
    "data",
    "say"
  ],
  "title": "Cause and effect",
  "type": "object"
};
