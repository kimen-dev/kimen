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
  "tag": "ki-scene-versus",
  "whenNotToUse": "Use ranking for more than two options or before-after for two states of one subject.",
  "whenToUse": "To compare two options side by side against shared criteria."
};
export const descriptor: SceneDescriptor = {
  "avoid": "Use ranking for more than two options or before-after for two states of one subject.",
  "family": "compare-and-compose",
  "fields": {
    "left": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "hr",
        "slot": "label"
      }
    },
    "right": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "hg",
        "slot": "label"
      }
    },
    "rows": {
      "item": {
        "fields": {
          "criterion": {
            "kind": "text",
            "max": 60,
            "min": 1,
            "nonblank": true,
            "required": true,
            "target": {
              "pattern": "l{i}",
              "slot": "text"
            }
          },
          "left": {
            "kind": "text",
            "max": 60,
            "min": 1,
            "nonblank": true,
            "required": true,
            "target": {
              "pattern": "r{i}",
              "slot": "label"
            }
          },
          "right": {
            "kind": "text",
            "max": 60,
            "min": 1,
            "nonblank": true,
            "required": true,
            "target": {
              "pattern": "g{i}",
              "slot": "label"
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
  "id": "versus",
  "name": "Versus",
  "parts": [
    {
      "pattern": "hr"
    },
    {
      "pattern": "hg"
    },
    {
      "list": "rows",
      "pattern": "l{i}"
    },
    {
      "list": "rows",
      "pattern": "r{i}"
    },
    {
      "list": "rows",
      "pattern": "g{i}"
    }
  ],
  "question": "How do these two differ?",
  "schedule": {
    "list": "rows",
    "profiles": {
      "2": {
        "duration": 8.6,
        "steps": [
          [
            0,
            "Meet the two options."
          ],
          [
            1.8,
            "Compare the first criterion."
          ],
          [
            4.2,
            "Compare the second criterion."
          ],
          [
            6.6,
            "Choose according to the criteria that matter."
          ]
        ]
      },
      "3": {
        "duration": 11,
        "steps": [
          [
            0,
            "Two ways to ask a server for data."
          ],
          [
            1.8,
            "Drawing a view often needs several REST requests or one GraphQL request."
          ],
          [
            4.2,
            "In REST the server sets the response shape. In GraphQL the client does."
          ],
          [
            6.6,
            "HTTP caching is direct in REST and takes more work in GraphQL."
          ],
          [
            9,
            "Choose according to the criteria that matter."
          ]
        ]
      },
      "4": {
        "duration": 11,
        "steps": [
          [
            0,
            "Meet the two options."
          ],
          [
            1.6,
            "Compare the first criterion."
          ],
          [
            3.55,
            "Compare the second criterion."
          ],
          [
            5.5,
            "Compare the next criteria."
          ],
          [
            7.45,
            "Compare the remaining criteria."
          ],
          [
            9.4,
            "Choose according to the criteria that matter."
          ]
        ]
      },
      "5": {
        "duration": 11,
        "steps": [
          [
            0,
            "Meet the two options."
          ],
          [
            1.6,
            "Compare the first criterion."
          ],
          [
            3.55,
            "Compare the second criterion."
          ],
          [
            5.5,
            "Compare the next criteria."
          ],
          [
            7.45,
            "Compare the remaining criteria."
          ],
          [
            9.4,
            "Choose according to the criteria that matter."
          ]
        ]
      },
      "6": {
        "duration": 11,
        "steps": [
          [
            0,
            "Meet the two options."
          ],
          [
            1.6,
            "Compare the first criterion."
          ],
          [
            3.55,
            "Compare the second criterion."
          ],
          [
            5.5,
            "Compare the next criteria."
          ],
          [
            7.45,
            "Compare the remaining criteria."
          ],
          [
            9.4,
            "Choose according to the criteria that matter."
          ]
        ]
      }
    }
  },
  "use": "To compare two options side by side against shared criteria."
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
                "rows": {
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
                "rows": {
                  "maxItems": 3,
                  "minItems": 3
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
                "rows": {
                  "maxItems": 4,
                  "minItems": 4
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
                "rows": {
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
                "rows": {
                  "maxItems": 6,
                  "minItems": 6
                }
              }
            },
            "say": {
              "maxItems": 6,
              "minItems": 6
            }
          }
        }
      ]
    }
  ],
  "description": "How do these two differ?",
  "properties": {
    "data": {
      "additionalProperties": false,
      "properties": {
        "left": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        },
        "right": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        },
        "rows": {
          "items": {
            "additionalProperties": false,
            "properties": {
              "criterion": {
                "maxLength": 60,
                "minLength": 1,
                "pattern": "\\S",
                "type": "string"
              },
              "left": {
                "maxLength": 60,
                "minLength": 1,
                "pattern": "\\S",
                "type": "string"
              },
              "right": {
                "maxLength": 60,
                "minLength": 1,
                "pattern": "\\S",
                "type": "string"
              }
            },
            "required": [
              "criterion",
              "left",
              "right"
            ],
            "type": "object"
          },
          "maxItems": 6,
          "minItems": 2,
          "type": "array"
        }
      },
      "required": [
        "left",
        "right",
        "rows"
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
      "const": "versus"
    }
  },
  "required": [
    "type",
    "data",
    "say"
  ],
  "title": "Versus",
  "type": "object"
};
