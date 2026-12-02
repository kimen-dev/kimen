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
    "returns-label": {
      "type": "string",
      "description": "Override the scene's return heading. Falls back to the authored label or \"Returns\"."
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
  "tag": "ki-scene-call-stack",
  "whenNotToUse": "For one function executing (trace) or a static hierarchy (tree).",
  "whenToUse": "To follow nested calls as frames are pushed and values collect beneath the Returns heading."
};
export const descriptor: SceneDescriptor = {
  "avoid": "For one function executing (trace) or a static hierarchy (tree).",
  "family": "code-and-ai",
  "fields": {
    "code": {
      "item": {
        "kind": "text",
        "max": 60,
        "nonblank": true,
        "required": true,
        "target": {
          "pattern": "c{i}",
          "slot": "text"
        }
      },
      "kind": "list",
      "max": 6,
      "min": 2,
      "required": true
    },
    "frames": {
      "item": {
        "kind": "text",
        "max": 60,
        "nonblank": true,
        "required": true,
        "target": {
          "pattern": "f{i}",
          "slot": "label"
        }
      },
      "kind": "list",
      "max": 6,
      "min": 2,
      "required": true
    },
    "result": {
      "kind": "text",
      "max": 60,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "res",
        "slot": "text"
      }
    },
    "returns": {
      "item": {
        "kind": "text",
        "max": 60,
        "nonblank": true,
        "required": true
      },
      "kind": "list",
      "max": 5,
      "min": 1,
      "required": true
    },
    "returnsLabel": {
      "kind": "text",
      "max": 60,
      "nonblank": true,
      "target": {
        "pattern": "returns-heading",
        "slot": "text"
      }
    },
    "stackTitle": {
      "kind": "text",
      "max": 60,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "sh",
        "slot": "text"
      }
    }
  },
  "id": "call-stack",
  "name": "Call stack",
  "parts": [
    {
      "pattern": "code"
    },
    {
      "pattern": "sh"
    },
    {
      "pattern": "res"
    },
    {
      "pattern": "returns-heading"
    },
    {
      "list": "code",
      "pattern": "c{i}"
    },
    {
      "list": "frames",
      "pattern": "f{i}"
    },
    {
      "list": "returns",
      "pattern": "r{i}"
    },
    {
      "pattern": "p1"
    },
    {
      "pattern": "k1"
    },
    {
      "pattern": "p2"
    },
    {
      "pattern": "k2"
    },
    {
      "pattern": "p3"
    },
    {
      "pattern": "k3"
    },
    {
      "pattern": "p4"
    },
    {
      "pattern": "k4"
    },
    {
      "pattern": "p5"
    },
    {
      "pattern": "k5"
    }
  ],
  "question": "Who calls whom, and how does it unwind?",
  "rules": [
    {
      "code": "return-count",
      "kind": "list-length-offset",
      "message": "needs one return per non-root frame",
      "offset": -1,
      "path": "returns",
      "source": "frames"
    }
  ],
  "schedule": {
    "profile": {
      "duration": 9,
      "steps": [
        [
          0,
          "main calls factorial(3): a frame is pushed."
        ],
        [
          2,
          "factorial(3) needs factorial(2), which needs factorial(1)."
        ],
        [
          4.2,
          "factorial(1) is the base case: it returns 1."
        ],
        [
          6,
          "Each return pops a frame and multiplies: 2, then 6."
        ]
      ]
    }
  },
  "use": "To follow nested calls as frames are pushed and values collect beneath the Returns heading."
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
                "frames": {
                  "maxItems": 2,
                  "minItems": 2
                },
                "returns": {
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
                "frames": {
                  "maxItems": 3,
                  "minItems": 3
                },
                "returns": {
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
                "frames": {
                  "maxItems": 4,
                  "minItems": 4
                },
                "returns": {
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
                "frames": {
                  "maxItems": 5,
                  "minItems": 5
                },
                "returns": {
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
                "frames": {
                  "maxItems": 6,
                  "minItems": 6
                },
                "returns": {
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
  "description": "Who calls whom, and how does it unwind?",
  "properties": {
    "data": {
      "additionalProperties": false,
      "properties": {
        "code": {
          "items": {
            "maxLength": 60,
            "pattern": "\\S",
            "type": "string"
          },
          "maxItems": 6,
          "minItems": 2,
          "type": "array"
        },
        "frames": {
          "items": {
            "maxLength": 60,
            "pattern": "\\S",
            "type": "string"
          },
          "maxItems": 6,
          "minItems": 2,
          "type": "array"
        },
        "result": {
          "maxLength": 60,
          "pattern": "\\S",
          "type": "string"
        },
        "returns": {
          "items": {
            "maxLength": 60,
            "pattern": "\\S",
            "type": "string"
          },
          "maxItems": 5,
          "minItems": 1,
          "type": "array"
        },
        "returnsLabel": {
          "maxLength": 60,
          "pattern": "\\S",
          "type": "string"
        },
        "stackTitle": {
          "maxLength": 60,
          "pattern": "\\S",
          "type": "string"
        }
      },
      "required": [
        "code",
        "frames",
        "stackTitle",
        "returns",
        "result"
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
      "const": "call-stack"
    }
  },
  "required": [
    "type",
    "data",
    "say"
  ],
  "title": "Call stack",
  "type": "object"
};
