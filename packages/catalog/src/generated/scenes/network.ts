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
  "tag": "ki-scene-network",
  "whenNotToUse": "For a strict hierarchy or a sequence of steps.",
  "whenToUse": "To follow a request through connected services and show a failure spreading."
};
export const descriptor: SceneDescriptor = {
  "avoid": "For a strict hierarchy or a sequence of steps.",
  "family": "mechanisms",
  "fields": {
    "nodes": {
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
  "id": "network",
  "name": "Network",
  "parts": [
    {
      "pattern": "g"
    },
    {
      "pattern": "u"
    },
    {
      "pattern": "p"
    },
    {
      "pattern": "i"
    },
    {
      "pattern": "pa"
    },
    {
      "pattern": "db"
    },
    {
      "pattern": "eg1"
    },
    {
      "pattern": "eg2"
    },
    {
      "pattern": "e3"
    },
    {
      "pattern": "e4"
    },
    {
      "pattern": "e5"
    },
    {
      "pattern": "e6"
    },
    {
      "pattern": "e7"
    },
    {
      "pattern": "direct"
    },
    {
      "pattern": "g-failure"
    },
    {
      "pattern": "p-failure"
    },
    {
      "pattern": "pa-failure"
    }
  ],
  "question": "How is it connected, and what happens if one part fails?",
  "schedule": {
    "list": "nodes",
    "profiles": {
      "2": {
        "duration": 9.6,
        "steps": [
          [
            0,
            "These services are connected."
          ],
          [
            2.4,
            "A request follows the entry route."
          ],
          [
            5,
            "A service on that route fails."
          ],
          [
            6.6,
            "The failure travels back through its dependencies."
          ]
        ]
      },
      "3": {
        "duration": 9.6,
        "steps": [
          [
            0,
            "These services are connected."
          ],
          [
            2.4,
            "A request follows the entry route."
          ],
          [
            5,
            "A service on that route fails."
          ],
          [
            6.6,
            "The failure travels back through its dependencies."
          ]
        ]
      },
      "4": {
        "duration": 9.6,
        "steps": [
          [
            0,
            "These services are connected."
          ],
          [
            2.4,
            "A request follows the entry route."
          ],
          [
            5,
            "A service on that route fails."
          ],
          [
            6.6,
            "The failure travels back through its dependencies."
          ]
        ]
      },
      "5": {
        "duration": 9.6,
        "steps": [
          [
            0,
            "These services are connected."
          ],
          [
            2.4,
            "A request follows the entry route."
          ],
          [
            5,
            "A service on that route fails."
          ],
          [
            6.6,
            "The failure travels back through its dependencies."
          ]
        ]
      },
      "6": {
        "duration": 9.6,
        "steps": [
          [
            0,
            "Six connected services."
          ],
          [
            2.4,
            "A request comes in through the gateway and crosses the network."
          ],
          [
            5,
            "If Payments fails..."
          ],
          [
            6.6,
            "...the failure spreads to whoever depends on it."
          ]
        ]
      }
    }
  },
  "use": "To follow a request through connected services and show a failure spreading."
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
                "nodes": {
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
                "nodes": {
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
                "nodes": {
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
                "nodes": {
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
                "nodes": {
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
  "description": "How is it connected, and what happens if one part fails?",
  "properties": {
    "data": {
      "additionalProperties": false,
      "properties": {
        "nodes": {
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
        "nodes"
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
      "const": "network"
    }
  },
  "required": [
    "type",
    "data",
    "say"
  ],
  "title": "Network",
  "type": "object"
};
