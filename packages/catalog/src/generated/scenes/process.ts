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
  "tag": "ki-scene-process",
  "whenNotToUse": "For branching, concurrent or cyclic relationships.",
  "whenToUse": "To explain an ordered pipeline, recipe or build."
};
export const descriptor: SceneDescriptor = {
  "avoid": "For branching, concurrent or cyclic relationships.",
  "family": "mechanisms",
  "fields": {
    "items": {
      "item": {
        "fields": {
          "index": {
            "kind": "text",
            "max": 60,
            "target": {
              "pattern": "n{i}",
              "slot": "text"
            }
          },
          "label": {
            "kind": "text",
            "max": 60,
            "min": 1,
            "nonblank": true,
            "required": true,
            "target": {
              "pattern": "b{i}",
              "slot": "label"
            }
          },
          "note": {
            "kind": "text",
            "max": 60,
            "target": {
              "pattern": "b{i}",
              "slot": "note"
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
  "id": "process",
  "name": "Process",
  "parts": [
    {
      "list": "items",
      "pattern": "b{i}"
    },
    {
      "list": "items",
      "pattern": "n{i}"
    },
    {
      "list": "items",
      "offset": -1,
      "pattern": "a{i}"
    },
    {
      "list": "items",
      "offset": -1,
      "pattern": "h{i}"
    },
    {
      "pattern": "rail"
    },
    {
      "pattern": "tk"
    }
  ],
  "question": "How does it work, step by step?",
  "schedule": {
    "list": "items",
    "profiles": {
      "2": {
        "duration": 6,
        "steps": [
          [
            0,
            "The process starts at the first stage."
          ],
          [
            2.2,
            "The marker moves to the next stage."
          ],
          [
            4.2,
            "The process reaches the final stage."
          ]
        ]
      },
      "3": {
        "duration": 7.5,
        "steps": [
          [
            0,
            "The process starts at the first stage."
          ],
          [
            2.2,
            "The marker moves to the next stage."
          ],
          [
            3.9,
            "The marker moves to the next stage."
          ],
          [
            5.7,
            "The process reaches the final stage."
          ]
        ]
      },
      "4": {
        "duration": 9.2,
        "steps": [
          [
            0,
            "The process starts at the first stage."
          ],
          [
            2.2,
            "The marker moves to the next stage."
          ],
          [
            3.9,
            "The marker moves to the next stage."
          ],
          [
            5.6,
            "The marker moves to the next stage."
          ],
          [
            7.4,
            "The process reaches the final stage."
          ]
        ]
      },
      "5": {
        "duration": 10.1,
        "steps": [
          [
            0,
            "The process starts at the first stage."
          ],
          [
            2,
            "The marker moves to the next stage."
          ],
          [
            3.6,
            "The marker moves to the next stage."
          ],
          [
            5.2,
            "The marker moves to the next stage."
          ],
          [
            6.8,
            "The marker moves to the next stage."
          ],
          [
            8.4,
            "The process reaches the final stage."
          ]
        ]
      },
      "6": {
        "duration": 11,
        "steps": [
          [
            0,
            "The process starts at the first stage."
          ],
          [
            1.8,
            "The marker moves to the next stage."
          ],
          [
            3.3,
            "The marker moves to the next stage."
          ],
          [
            4.8,
            "The marker moves to the next stage."
          ],
          [
            6.3,
            "The marker moves to the next stage."
          ],
          [
            7.8,
            "The marker moves to the next stage."
          ],
          [
            9.3,
            "The process reaches the final stage."
          ]
        ]
      }
    }
  },
  "use": "To explain an ordered pipeline, recipe or build."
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
                "items": {
                  "maxItems": 2,
                  "minItems": 2
                }
              }
            },
            "say": {
              "maxItems": 3,
              "minItems": 3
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
                "items": {
                  "maxItems": 4,
                  "minItems": 4
                }
              }
            },
            "say": {
              "maxItems": 5,
              "minItems": 5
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
                }
              }
            },
            "say": {
              "maxItems": 6,
              "minItems": 6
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
                }
              }
            },
            "say": {
              "maxItems": 7,
              "minItems": 7
            }
          }
        }
      ]
    }
  ],
  "description": "How does it work, step by step?",
  "properties": {
    "data": {
      "additionalProperties": false,
      "properties": {
        "items": {
          "items": {
            "additionalProperties": false,
            "properties": {
              "index": {
                "maxLength": 60,
                "type": "string"
              },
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
      "type": "array"
    },
    "type": {
      "const": "process"
    }
  },
  "required": [
    "type",
    "data",
    "say"
  ],
  "title": "Process",
  "type": "object"
};
