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
  "tag": "ki-scene-stack",
  "whenNotToUse": "For unordered peers (Network) or a sequence in time (Process).",
  "whenToUse": "To show dependent layers and follow a request down and its response back up."
};
export const descriptor: SceneDescriptor = {
  "avoid": "For unordered peers (Network) or a sequence in time (Process).",
  "family": "things-and-quantities",
  "fields": {
    "layers": {
      "item": {
        "fields": {
          "label": {
            "kind": "text",
            "max": 60,
            "min": 1,
            "nonblank": true,
            "required": true,
            "target": {
              "pattern": "l{i}",
              "slot": "label"
            }
          },
          "note": {
            "kind": "text",
            "max": 60,
            "target": {
              "pattern": "d{i}",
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
    }
  },
  "id": "stack",
  "name": "Stack of layers",
  "parts": [
    {
      "list": "layers",
      "pattern": "l{i}"
    },
    {
      "list": "layers",
      "pattern": "d{i}"
    },
    {
      "pattern": "tk"
    }
  ],
  "question": "How is it organized, from top to bottom?",
  "schedule": {
    "list": "layers",
    "profiles": {
      "2": {
        "duration": 8.6,
        "steps": [
          [
            0,
            "An app is organized in layers."
          ],
          [
            2,
            "Pulled apart, each one shows what it does."
          ],
          [
            4,
            "A request goes down, layer by layer..."
          ],
          [
            6.2,
            "...and the response comes back up the same way."
          ]
        ]
      },
      "3": {
        "duration": 9,
        "steps": [
          [
            0,
            "An app is organized in layers."
          ],
          [
            2.1,
            "Pulled apart, each one shows what it does."
          ],
          [
            4.2,
            "A request goes down, layer by layer..."
          ],
          [
            6.6,
            "...and the response comes back up the same way."
          ]
        ]
      },
      "4": {
        "duration": 9.4,
        "steps": [
          [
            0,
            "An app is organized in layers."
          ],
          [
            2.2,
            "Pulled apart, each one shows what it does."
          ],
          [
            4.4,
            "A request goes down, layer by layer..."
          ],
          [
            6.9,
            "...and the response comes back up the same way."
          ]
        ]
      },
      "5": {
        "duration": 9.8,
        "steps": [
          [
            0,
            "An app is organized in layers."
          ],
          [
            2.2,
            "Pulled apart, each one shows what it does."
          ],
          [
            4.4,
            "A request goes down, layer by layer..."
          ],
          [
            7,
            "...and the response comes back up the same way."
          ]
        ]
      },
      "6": {
        "duration": 10.4,
        "steps": [
          [
            0,
            "An app is organized in layers."
          ],
          [
            2.2,
            "Pulled apart, each one shows what it does."
          ],
          [
            4.6,
            "A request goes down, layer by layer..."
          ],
          [
            7.4,
            "...and the response comes back up the same way."
          ]
        ]
      }
    }
  },
  "use": "To show dependent layers and follow a request down and its response back up."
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
                "layers": {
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
                "layers": {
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
                "layers": {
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
                "layers": {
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
        },
        {
          "properties": {
            "data": {
              "properties": {
                "layers": {
                  "maxItems": 6,
                  "minItems": 6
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
    }
  ],
  "description": "How is it organized, from top to bottom?",
  "properties": {
    "data": {
      "additionalProperties": false,
      "properties": {
        "layers": {
          "items": {
            "additionalProperties": false,
            "properties": {
              "label": {
                "maxLength": 60,
                "minLength": 1,
                "pattern": "\\S",
                "type": "string"
              },
              "note": {
                "maxLength": 60,
                "type": "string"
              }
            },
            "required": [
              "label"
            ],
            "type": "object"
          },
          "maxItems": 6,
          "minItems": 2,
          "type": "array"
        }
      },
      "required": [
        "layers"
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
      "const": "stack"
    }
  },
  "required": [
    "type",
    "data",
    "say"
  ],
  "title": "Stack of layers",
  "type": "object"
};
