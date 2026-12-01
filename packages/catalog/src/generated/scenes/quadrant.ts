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
        "reduced"
      ],
      "description": "Use continuous frames, step ends or the user’s motion preference.",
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
  "tag": "ki-scene-quadrant",
  "whenNotToUse": "Use ranking for one criterion or relationship for exact numeric positions.",
  "whenToUse": "To place items into four groups defined by two axes and their intersection."
};
export const descriptor: SceneDescriptor = {
  "avoid": "Use ranking for one criterion or relationship for exact numeric positions.",
  "family": "compare-and-compose",
  "fields": {
    "items": {
      "item": {
        "kind": "text",
        "max": 60,
        "min": 1,
        "nonblank": true,
        "required": true,
        "target": {
          "pattern": "t{i}",
          "slot": "text"
        }
      },
      "kind": "list",
      "max": 6,
      "min": 2,
      "required": true
    },
    "placements": {
      "item": {
        "enum": [
          0,
          1,
          2,
          3
        ],
        "kind": "integer"
      },
      "kind": "list",
      "max": 6,
      "min": 2
    },
    "quadrants": {
      "item": {
        "kind": "text",
        "max": 60,
        "min": 1,
        "nonblank": true,
        "required": true,
        "target": {
          "pattern": "q{i}",
          "slot": "text"
        }
      },
      "kind": "list",
      "max": 4,
      "min": 4,
      "required": true
    },
    "x": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "lx",
        "slot": "text"
      }
    },
    "y": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "ly",
        "slot": "text"
      }
    }
  },
  "id": "quadrant",
  "name": "2×2 matrix",
  "parts": [
    {
      "pattern": "ax"
    },
    {
      "pattern": "dv"
    },
    {
      "pattern": "dh"
    },
    {
      "pattern": "lx"
    },
    {
      "pattern": "ly"
    },
    {
      "list": "quadrants",
      "pattern": "q{i}"
    },
    {
      "list": "items",
      "pattern": "d{i}"
    },
    {
      "list": "items",
      "pattern": "t{i}"
    }
  ],
  "question": "Where does each option fall on two criteria?",
  "rules": [
    {
      "code": "placement-count",
      "kind": "list-length-offset",
      "message": "must contain one quadrant index per item",
      "offset": 0,
      "path": "placements",
      "source": "items"
    }
  ],
  "schedule": {
    "profile": {
      "duration": 8.2,
      "steps": [
        [
          0,
          "Read the two axes."
        ],
        [
          1.8,
          "Four quadrants help separate the choices."
        ],
        [
          3.8,
          "Each item lands in its place."
        ],
        [
          6,
          "Consider the top-left quadrant first."
        ]
      ]
    }
  },
  "use": "To place items into four groups defined by two axes and their intersection."
};
export const schema: Readonly<Record<string, unknown>> = {
  "$comment": "",
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "additionalProperties": false,
  "allOf": [
    {
      "if": {
        "properties": {
          "data": {
            "allOf": [
              {
                "required": [
                  "placements"
                ]
              }
            ]
          }
        }
      },
      "then": {
        "oneOf": [
          {
            "properties": {
              "data": {
                "properties": {
                  "items": {
                    "maxItems": 2,
                    "minItems": 2
                  },
                  "placements": {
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
                  "items": {
                    "maxItems": 3,
                    "minItems": 3
                  },
                  "placements": {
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
                  "items": {
                    "maxItems": 4,
                    "minItems": 4
                  },
                  "placements": {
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
                  "items": {
                    "maxItems": 5,
                    "minItems": 5
                  },
                  "placements": {
                    "maxItems": 5,
                    "minItems": 5
                  }
                }
              }
            }
          },
          {
            "properties": {
              "data": {
                "properties": {
                  "items": {
                    "maxItems": 6,
                    "minItems": 6
                  },
                  "placements": {
                    "maxItems": 6,
                    "minItems": 6
                  }
                }
              }
            }
          }
        ]
      }
    }
  ],
  "description": "Where does each option fall on two criteria?",
  "properties": {
    "data": {
      "additionalProperties": false,
      "properties": {
        "items": {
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
        "placements": {
          "items": {
            "enum": [
              0,
              1,
              2,
              3
            ],
            "type": "integer"
          },
          "maxItems": 6,
          "minItems": 2,
          "type": "array"
        },
        "quadrants": {
          "items": {
            "maxLength": 60,
            "minLength": 1,
            "pattern": "\\S",
            "type": "string"
          },
          "maxItems": 4,
          "minItems": 4,
          "type": "array"
        },
        "x": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        },
        "y": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        }
      },
      "required": [
        "x",
        "y",
        "quadrants",
        "items"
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
      "const": "quadrant"
    }
  },
  "required": [
    "type",
    "data",
    "say"
  ],
  "title": "2×2 matrix",
  "type": "object"
};
