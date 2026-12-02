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
  "tag": "ki-scene-big-number",
  "whenNotToUse": "For comparisons, rankings or change over time.",
  "whenToUse": "To explain one figure by showing the factors that produce it."
};
export const descriptor: SceneDescriptor = {
  "avoid": "For comparisons, rankings or change over time.",
  "family": "things-and-quantities",
  "fields": {
    "factors": {
      "item": {
        "kind": "text",
        "max": 60,
        "min": 1,
        "nonblank": true,
        "required": true,
        "target": {
          "pattern": "c{i}",
          "slot": "label"
        }
      },
      "kind": "list",
      "max": 6,
      "min": 2,
      "required": true
    },
    "operators": {
      "item": {
        "kind": "text",
        "max": 60,
        "min": 1,
        "nonblank": true,
        "required": true,
        "target": {
          "pattern": "x{i}",
          "slot": "text"
        }
      },
      "kind": "list",
      "max": 5,
      "min": 1,
      "required": true
    },
    "question": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "q",
        "slot": "text"
      }
    },
    "unit": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "u",
        "slot": "text"
      }
    },
    "value": {
      "kind": "number",
      "required": true,
      "target": {
        "pattern": "n",
        "slot": "number"
      }
    }
  },
  "id": "big-number",
  "name": "Key figure",
  "parts": [
    {
      "pattern": "q"
    },
    {
      "pattern": "n"
    },
    {
      "pattern": "u"
    },
    {
      "list": "factors",
      "pattern": "c{i}"
    },
    {
      "list": "operators",
      "pattern": "x{i}"
    }
  ],
  "question": "How much is it?",
  "rules": [
    {
      "code": "operator-count",
      "kind": "list-length-offset",
      "message": "needs one sign between each pair of factors",
      "offset": -1,
      "path": "operators",
      "source": "factors"
    }
  ],
  "schedule": {
    "profile": {
      "duration": 8.8,
      "steps": [
        [
          0,
          "How many seconds are in a day?"
        ],
        [
          1.6,
          "Eighty-six thousand four hundred."
        ],
        [
          4.2,
          "It is 24 hours times 60 minutes times 60 seconds."
        ],
        [
          6.8,
          "A big number reads better next to its reference."
        ]
      ]
    }
  },
  "use": "To explain one figure by showing the factors that produce it."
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
                "factors": {
                  "maxItems": 2,
                  "minItems": 2
                },
                "operators": {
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
                "factors": {
                  "maxItems": 3,
                  "minItems": 3
                },
                "operators": {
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
                "factors": {
                  "maxItems": 4,
                  "minItems": 4
                },
                "operators": {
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
                "factors": {
                  "maxItems": 5,
                  "minItems": 5
                },
                "operators": {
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
                "factors": {
                  "maxItems": 6,
                  "minItems": 6
                },
                "operators": {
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
  "description": "How much is it?",
  "properties": {
    "data": {
      "additionalProperties": false,
      "properties": {
        "factors": {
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
        "operators": {
          "items": {
            "maxLength": 60,
            "minLength": 1,
            "pattern": "\\S",
            "type": "string"
          },
          "maxItems": 5,
          "minItems": 1,
          "type": "array"
        },
        "question": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        },
        "unit": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        },
        "value": {
          "type": "number"
        }
      },
      "required": [
        "question",
        "value",
        "unit",
        "factors",
        "operators"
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
      "const": "big-number"
    }
  },
  "required": [
    "type",
    "data",
    "say"
  ],
  "title": "Key figure",
  "type": "object"
};
