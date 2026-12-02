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
  "tag": "ki-scene-exchange",
  "whenNotToUse": "For a single actor progressing through steps or an exchange with arbitrary routes.",
  "whenToUse": "To narrate messages between two or three actors along fixed lifelines."
};
export const descriptor: SceneDescriptor = {
  "avoid": "For a single actor progressing through steps or an exchange with arbitrary routes.",
  "family": "mechanisms",
  "fields": {
    "actors": {
      "item": {
        "fields": {
          "label": {
            "kind": "text",
            "max": 60,
            "min": 1,
            "nonblank": true,
            "required": true,
            "target": {
              "pattern": "a{i}",
              "slot": "label"
            }
          },
          "note": {
            "kind": "text",
            "max": 60,
            "target": {
              "pattern": "a{i}",
              "slot": "note"
            }
          }
        },
        "kind": "object"
      },
      "kind": "list",
      "max": 3,
      "min": 2,
      "required": true
    },
    "messages": {
      "item": {
        "kind": "text",
        "max": 60,
        "min": 1,
        "nonblank": true,
        "required": true
      },
      "kind": "list",
      "max": 6,
      "min": 2,
      "required": true
    }
  },
  "id": "exchange",
  "name": "Exchange",
  "parts": [
    {
      "list": "actors",
      "pattern": "a{i}"
    },
    {
      "list": "actors",
      "pattern": "v{i}"
    },
    {
      "pattern": "m1"
    },
    {
      "pattern": "m1t"
    },
    {
      "pattern": "m2"
    },
    {
      "pattern": "m2t"
    },
    {
      "pattern": "m3"
    },
    {
      "pattern": "m3t"
    },
    {
      "pattern": "m4"
    },
    {
      "pattern": "m4t"
    },
    {
      "pattern": "m5"
    },
    {
      "pattern": "m5t"
    },
    {
      "pattern": "m6"
    },
    {
      "pattern": "m6t"
    },
    {
      "pattern": "tk"
    }
  ],
  "question": "Who sends what to whom, and in what order?",
  "schedule": {
    "list": "messages",
    "profiles": {
      "2": {
        "duration": 6.4,
        "steps": [
          [
            0,
            "Introduce the actors."
          ],
          [
            2.2,
            "Follow the next message."
          ],
          [
            4.4,
            "Follow the next message."
          ]
        ]
      },
      "3": {
        "duration": 8.8,
        "steps": [
          [
            0,
            "Three actors: you, the app and the authorization server."
          ],
          [
            2.2,
            "The app never asks for your password: it sends you to the server."
          ],
          [
            4.4,
            "Only there do you sign in."
          ],
          [
            6.4,
            "In the end, the app gets a token with limited permissions."
          ]
        ]
      },
      "4": {
        "duration": 9.4,
        "steps": [
          [
            0,
            "Introduce the actors."
          ],
          [
            2.2,
            "Follow the next message."
          ],
          [
            4,
            "Follow the next message."
          ],
          [
            5.8,
            "Follow the next message."
          ],
          [
            7.6,
            "Follow the next message."
          ]
        ]
      },
      "5": {
        "duration": 10.2,
        "steps": [
          [
            0,
            "Introduce the actors."
          ],
          [
            1.9,
            "Follow the next message."
          ],
          [
            3.5,
            "Follow the next message."
          ],
          [
            5.1,
            "Follow the next message."
          ],
          [
            6.7,
            "Follow the next message."
          ],
          [
            8.3,
            "The exchange closes with its final messages."
          ]
        ]
      },
      "6": {
        "duration": 10.8,
        "steps": [
          [
            0,
            "Introduce the actors."
          ],
          [
            1.9,
            "Follow the next message."
          ],
          [
            3.5,
            "Follow the next message."
          ],
          [
            5.1,
            "Follow the next message."
          ],
          [
            6.7,
            "Follow the next message."
          ],
          [
            8.3,
            "The exchange closes with its final messages."
          ]
        ]
      }
    }
  },
  "use": "To narrate messages between two or three actors along fixed lifelines."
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
                "messages": {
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
                "messages": {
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
                "messages": {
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
                "messages": {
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
                "messages": {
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
  "description": "Who sends what to whom, and in what order?",
  "properties": {
    "data": {
      "additionalProperties": false,
      "properties": {
        "actors": {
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
          "maxItems": 3,
          "minItems": 2,
          "type": "array"
        },
        "messages": {
          "items": {
            "maxLength": 60,
            "minLength": 1,
            "pattern": "\\S",
            "type": "string"
          },
          "maxItems": 6,
          "minItems": 2,
          "type": "array"
        }
      },
      "required": [
        "actors",
        "messages"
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
      "const": "exchange"
    }
  },
  "required": [
    "type",
    "data",
    "say"
  ],
  "title": "Exchange",
  "type": "object"
};
