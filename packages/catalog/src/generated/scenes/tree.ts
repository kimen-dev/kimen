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
  "tag": "ki-scene-tree",
  "whenNotToUse": "For many-to-many connections or flat lists.",
  "whenToUse": "To explain a hierarchy by opening one level or branch at a time."
};
export const descriptor: SceneDescriptor = {
  "avoid": "For many-to-many connections or flat lists.",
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
      "max": 9,
      "min": 2,
      "required": true
    }
  },
  "id": "tree",
  "name": "Tree",
  "parts": [
    {
      "pattern": "html"
    },
    {
      "pattern": "head"
    },
    {
      "pattern": "ehead"
    },
    {
      "pattern": "body"
    },
    {
      "pattern": "ebody"
    },
    {
      "pattern": "title"
    },
    {
      "pattern": "etitle"
    },
    {
      "pattern": "header"
    },
    {
      "pattern": "eheader"
    },
    {
      "pattern": "main"
    },
    {
      "pattern": "emain"
    },
    {
      "pattern": "footer"
    },
    {
      "pattern": "efooter"
    },
    {
      "pattern": "article"
    },
    {
      "pattern": "earticle"
    },
    {
      "pattern": "aside"
    },
    {
      "pattern": "easide"
    }
  ],
  "question": "How does it branch?",
  "schedule": {
    "list": "nodes",
    "profiles": {
      "2": {
        "duration": 6.2,
        "steps": [
          [
            0,
            "The hierarchy starts at the root."
          ],
          [
            2,
            "The first branches open."
          ],
          [
            4.2,
            "Each level opens only when needed."
          ]
        ]
      },
      "3": {
        "duration": 6.2,
        "steps": [
          [
            0,
            "The hierarchy starts at the root."
          ],
          [
            2,
            "The first branches open."
          ],
          [
            4.2,
            "Each level opens only when needed."
          ]
        ]
      },
      "4": {
        "duration": 6.2,
        "steps": [
          [
            0,
            "The hierarchy starts at the root."
          ],
          [
            2,
            "The first branches open."
          ],
          [
            4.2,
            "Each level opens only when needed."
          ]
        ]
      },
      "5": {
        "duration": 8,
        "steps": [
          [
            0,
            "The root of the document: html."
          ],
          [
            1.8,
            "It opens into two branches: head and body."
          ],
          [
            3.8,
            "body holds header, main and footer."
          ],
          [
            6,
            "Each level opens only when needed."
          ]
        ]
      },
      "6": {
        "duration": 8,
        "steps": [
          [
            0,
            "The root of the document: html."
          ],
          [
            1.8,
            "It opens into two branches: head and body."
          ],
          [
            3.8,
            "body holds header, main and footer."
          ],
          [
            6,
            "Each level opens only when needed."
          ]
        ]
      },
      "7": {
        "duration": 8,
        "steps": [
          [
            0,
            "The root of the document: html."
          ],
          [
            1.8,
            "It opens into two branches: head and body."
          ],
          [
            3.8,
            "body holds header, main and footer."
          ],
          [
            6,
            "Each level opens only when needed."
          ]
        ]
      },
      "8": {
        "duration": 9.6,
        "steps": [
          [
            0,
            "The root of the document: html."
          ],
          [
            1.6,
            "It opens into two branches: head and body."
          ],
          [
            3.4,
            "body holds header, main and footer."
          ],
          [
            5.4,
            "We step into main: article and aside."
          ],
          [
            7.6,
            "Each level opens only when needed."
          ]
        ]
      },
      "9": {
        "duration": 9.6,
        "steps": [
          [
            0,
            "The root of the document: html."
          ],
          [
            1.6,
            "It opens into two branches: head and body."
          ],
          [
            3.4,
            "body holds header, main and footer."
          ],
          [
            5.4,
            "We step into main: article and aside."
          ],
          [
            7.6,
            "Each level opens only when needed."
          ]
        ]
      }
    }
  },
  "use": "To explain a hierarchy by opening one level or branch at a time."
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
              "maxItems": 3,
              "minItems": 3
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
              "maxItems": 3,
              "minItems": 3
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
              "maxItems": 3,
              "minItems": 3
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
        },
        {
          "properties": {
            "data": {
              "properties": {
                "nodes": {
                  "maxItems": 7,
                  "minItems": 7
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
                  "maxItems": 8,
                  "minItems": 8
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
                "nodes": {
                  "maxItems": 9,
                  "minItems": 9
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
  "description": "How does it branch?",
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
          "maxItems": 9,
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
      "const": "tree"
    }
  },
  "required": [
    "type",
    "data",
    "say"
  ],
  "title": "Tree",
  "type": "object"
};
