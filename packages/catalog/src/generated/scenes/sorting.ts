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
  "tag": "ki-scene-sorting",
  "whenNotToUse": "For source code execution (trace) or an already ordered result (ranking).",
  "whenToUse": "To show a small numeric array being compared and settled by selection sort."
};
export const descriptor: SceneDescriptor = {
  "avoid": "For source code execution (trace) or an already ordered result (ranking).",
  "family": "code-and-ai",
  "fields": {
    "values": {
      "item": {
        "kind": "text",
        "max": 60,
        "pattern": {
          "code": "format",
          "message": "must be a decimal number",
          "source": "^[+-]?(?:[0-9]+(?:\\.[0-9]+)?|\\.[0-9]+)$"
        },
        "target": {
          "pattern": "t{i}",
          "slot": "text"
        }
      },
      "kind": "list",
      "max": 7,
      "min": 2,
      "required": true
    }
  },
  "id": "sorting",
  "name": "Algorithm step by step",
  "parts": [
    {
      "list": "values",
      "pattern": "b{i}"
    },
    {
      "list": "values",
      "pattern": "t{i}"
    },
    {
      "list": "values",
      "pattern": "s{i}"
    },
    {
      "pattern": "axis"
    }
  ],
  "question": "How does the algorithm get there?",
  "schedule": {
    "list": "values",
    "profiles": {
      "2": {
        "duration": 6,
        "steps": [
          [
            0,
            "Two values in their starting order."
          ],
          [
            2,
            "Put the smallest first."
          ],
          [
            4,
            "Sorted."
          ]
        ]
      },
      "3": {
        "duration": 7.4,
        "steps": [
          [
            0,
            "The values are in their starting order."
          ],
          [
            1.6,
            "Put the smallest first."
          ],
          [
            3.8,
            "Repeat with the values still to place."
          ],
          [
            5.8,
            "Sorted."
          ]
        ]
      },
      "4": {
        "duration": 7.4,
        "steps": [
          [
            0,
            "The values are in their starting order."
          ],
          [
            1.6,
            "Put the smallest first."
          ],
          [
            3.8,
            "Repeat with the values still to place."
          ],
          [
            5.8,
            "Sorted."
          ]
        ]
      },
      "5": {
        "duration": 9.4,
        "steps": [
          [
            0,
            "The values are in their starting order."
          ],
          [
            1.6,
            "It finds the smallest and puts it first."
          ],
          [
            3.5,
            "It repeats with the rest: find, compare, swap."
          ],
          [
            6.2,
            "What is already in place changes state."
          ],
          [
            7.8,
            "Sorted."
          ]
        ]
      },
      "6": {
        "duration": 9.4,
        "steps": [
          [
            0,
            "The values are in their starting order."
          ],
          [
            1.6,
            "It finds the smallest and puts it first."
          ],
          [
            3.5,
            "It repeats with the rest: find, compare, swap."
          ],
          [
            6.2,
            "What is already in place changes state."
          ],
          [
            7.8,
            "Sorted."
          ]
        ]
      },
      "7": {
        "duration": 9.4,
        "steps": [
          [
            0,
            "Seven values, out of order."
          ],
          [
            1.6,
            "It finds the smallest and puts it first."
          ],
          [
            3.5,
            "It repeats with the rest: find, compare, swap."
          ],
          [
            6.2,
            "What is already in place changes state."
          ],
          [
            7.8,
            "Sorted."
          ]
        ]
      }
    }
  },
  "use": "To show a small numeric array being compared and settled by selection sort."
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
                "values": {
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
                "values": {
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
                "values": {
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
                "values": {
                  "maxItems": 5,
                  "minItems": 5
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
                "values": {
                  "maxItems": 6,
                  "minItems": 6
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
                "values": {
                  "maxItems": 7,
                  "minItems": 7
                }
              }
            },
            "say": {
              "maxItems": 5,
              "minItems": 5
            }
          }
        }
      ]
    }
  ],
  "description": "How does the algorithm get there?",
  "properties": {
    "data": {
      "additionalProperties": false,
      "properties": {
        "values": {
          "items": {
            "maxLength": 60,
            "pattern": "^[+-]?(?:[0-9]+(?:\\.[0-9]+)?|\\.[0-9]+)$",
            "type": "string"
          },
          "maxItems": 7,
          "minItems": 2,
          "type": "array"
        }
      },
      "required": [
        "values"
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
      "const": "sorting"
    }
  },
  "required": [
    "type",
    "data",
    "say"
  ],
  "title": "Algorithm step by step",
  "type": "object"
};
