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
  "tag": "ki-scene-part-whole",
  "whenNotToUse": "For parts with no measured share or changes between two totals.",
  "whenToUse": "To explain a total split into two to five shares."
};
export const descriptor: SceneDescriptor = {
  "avoid": "For parts with no measured share or changes between two totals.",
  "family": "compare-and-compose",
  "fields": {
    "check": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "tot2",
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
    "parts": {
      "item": {
        "fields": {
          "label": {
            "kind": "text",
            "max": 60,
            "min": 1,
            "nonblank": true,
            "required": true,
            "target": {
              "pattern": "n{i}",
              "slot": "text"
            }
          },
          "share": {
            "kind": "text",
            "max": 60,
            "min": 1,
            "nonblank": true,
            "required": true,
            "target": {
              "pattern": "p{i}",
              "slot": "text"
            }
          }
        },
        "kind": "object"
      },
      "kind": "list",
      "max": 5,
      "min": 2,
      "required": true
    },
    "total": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "tot",
        "slot": "text"
      }
    }
  },
  "id": "part-whole",
  "name": "Part and whole",
  "parts": [
    {
      "list": "parts",
      "pattern": "s{i}"
    },
    {
      "list": "parts",
      "pattern": "n{i}"
    },
    {
      "list": "parts",
      "pattern": "p{i}"
    },
    {
      "list": "parts",
      "pattern": "leader{i}"
    },
    {
      "pattern": "w"
    },
    {
      "pattern": "tot"
    },
    {
      "pattern": "tot2"
    },
    {
      "pattern": "note"
    }
  ],
  "quantityRules": [
    {
      "code": "share-total",
      "field": "share",
      "kind": "percentage-total",
      "message": "must sum to 100%",
      "path": "parts"
    }
  ],
  "question": "What is it made of, and how much of each?",
  "schedule": {
    "list": "parts",
    "profiles": {
      "2": {
        "duration": 8.8,
        "steps": [
          [
            0,
            "A page’s total load time, whole."
          ],
          [
            2,
            "It splits into its parts."
          ],
          [
            4.4,
            "Scripts take more than a third."
          ],
          [
            6.6,
            "And together they add back up to the total."
          ]
        ]
      },
      "3": {
        "duration": 8.8,
        "steps": [
          [
            0,
            "A page’s total load time, whole."
          ],
          [
            2,
            "It splits into its parts."
          ],
          [
            4.4,
            "Scripts take more than a third."
          ],
          [
            6.6,
            "And together they add back up to the total."
          ]
        ]
      },
      "4": {
        "duration": 8.8,
        "steps": [
          [
            0,
            "A page’s total load time, whole."
          ],
          [
            2,
            "It splits into its parts."
          ],
          [
            4.4,
            "Scripts take more than a third."
          ],
          [
            6.6,
            "And together they add back up to the total."
          ]
        ]
      },
      "5": {
        "duration": 8.8,
        "steps": [
          [
            0,
            "A page’s total load time, whole."
          ],
          [
            2,
            "It splits into its parts."
          ],
          [
            4.4,
            "Scripts take more than a third."
          ],
          [
            6.6,
            "And together they add back up to the total."
          ]
        ]
      }
    }
  },
  "use": "To explain a total split into two to five shares."
};
export const schema: Readonly<Record<string, unknown>> = {
  "$comment": "share-total: data.parts must sum to 100%",
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "additionalProperties": false,
  "allOf": [
    {
      "oneOf": [
        {
          "properties": {
            "data": {
              "properties": {
                "parts": {
                  "maxItems": 2,
                  "minItems": 2
                }
              }
            },
            "say": {
              "maxItems": 4,
              "minItems": 4
            }
          }
        },
        {
          "properties": {
            "data": {
              "properties": {
                "parts": {
                  "maxItems": 3,
                  "minItems": 3
                }
              }
            },
            "say": {
              "maxItems": 4,
              "minItems": 4
            }
          }
        },
        {
          "properties": {
            "data": {
              "properties": {
                "parts": {
                  "maxItems": 4,
                  "minItems": 4
                }
              }
            },
            "say": {
              "maxItems": 4,
              "minItems": 4
            }
          }
        },
        {
          "properties": {
            "data": {
              "properties": {
                "parts": {
                  "maxItems": 5,
                  "minItems": 5
                }
              }
            },
            "say": {
              "maxItems": 4,
              "minItems": 4
            }
          }
        }
      ]
    },
    {
      "properties": {
        "data": {
          "properties": {
            "parts": {
              "items": {
                "properties": {
                  "share": {
                    "pattern": "^(?=[0-9.]*[1-9])[0-9]+(?:\\.[0-9]+)?%$"
                  }
                }
              }
            }
          }
        }
      }
    }
  ],
  "description": "What is it made of, and how much of each?",
  "properties": {
    "data": {
      "additionalProperties": false,
      "properties": {
        "check": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        },
        "note": {
          "maxLength": 60,
          "type": "string"
        },
        "parts": {
          "items": {
            "additionalProperties": false,
            "properties": {
              "label": {
                "maxLength": 60,
                "minLength": 1,
                "pattern": "\\S",
                "type": "string"
              },
              "share": {
                "maxLength": 60,
                "minLength": 1,
                "pattern": "\\S",
                "type": "string"
              }
            },
            "required": [
              "label",
              "share"
            ],
            "type": "object"
          },
          "maxItems": 5,
          "minItems": 2,
          "type": "array"
        },
        "total": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        }
      },
      "required": [
        "parts",
        "total",
        "check"
      ],
      "type": "object"
    },
    "say": {
      "items": {
        "maxLength": 280,
        "pattern": "\\S",
        "type": "string"
      },
      "type": "array"
    },
    "type": {
      "const": "part-whole"
    }
  },
  "required": [
    "type",
    "data",
    "say"
  ],
  "title": "Part and whole",
  "type": "object"
};
