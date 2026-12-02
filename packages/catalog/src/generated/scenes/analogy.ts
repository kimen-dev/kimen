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
  "tag": "ki-scene-analogy",
  "whenNotToUse": "For comparing two things of the same kind or defining a term.",
  "whenToUse": "To map a new concept part by part onto something familiar."
};
export const descriptor: SceneDescriptor = {
  "avoid": "For comparing two things of the same kind or defining a term.",
  "family": "ideas-and-language",
  "fields": {
    "left": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "hl",
        "slot": "text"
      }
    },
    "pairs": {
      "item": {
        "fields": {
          "concept": {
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
          "everyday": {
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
          "note": {
            "kind": "text",
            "max": 60,
            "target": {
              "pattern": "r{i}",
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
    },
    "right": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "hr",
        "slot": "text"
      }
    }
  },
  "id": "analogy",
  "name": "Analogy",
  "parts": [
    {
      "pattern": "hl"
    },
    {
      "pattern": "hr"
    },
    {
      "list": "pairs",
      "pattern": "l{i}"
    },
    {
      "list": "pairs",
      "pattern": "r{i}"
    },
    {
      "list": "pairs",
      "pattern": "c{i}"
    },
    {
      "pattern": "k1"
    },
    {
      "pattern": "k2"
    }
  ],
  "question": "What is it like?",
  "schedule": {
    "list": "pairs",
    "profiles": {
      "2": {
        "duration": 6,
        "steps": [
          [
            0,
            "Here are the concept and its everyday equivalent."
          ],
          [
            2,
            "This part of the concept matches this everyday example."
          ],
          [
            4,
            "This part of the concept matches this everyday example."
          ]
        ]
      },
      "3": {
        "duration": 9.4,
        "steps": [
          [
            0,
            "On the left, the concept; on the right, something everyday."
          ],
          [
            2,
            "The database is the supermarket: it has it all, but it is far."
          ],
          [
            4.4,
            "The cache is the fridge: a little, close at hand."
          ],
          [
            6.6,
            "And the app is you: you check the fridge first."
          ]
        ]
      },
      "4": {
        "duration": 9.4,
        "steps": [
          [
            0,
            "Here are the concept and its everyday equivalent."
          ],
          [
            1.8,
            "This part of the concept matches this everyday example."
          ],
          [
            3.6,
            "This part of the concept matches this everyday example."
          ],
          [
            5.4,
            "This part of the concept matches this everyday example."
          ],
          [
            7.2,
            "This part of the concept matches this everyday example."
          ]
        ]
      },
      "5": {
        "duration": 10.8,
        "steps": [
          [
            0,
            "Here are the concept and its everyday equivalent."
          ],
          [
            1.8,
            "This part of the concept matches this everyday example."
          ],
          [
            3.6,
            "This part of the concept matches this everyday example."
          ],
          [
            5.4,
            "This part of the concept matches this everyday example."
          ],
          [
            7.2,
            "This part of the concept matches this everyday example."
          ],
          [
            9,
            "This part of the concept matches this everyday example."
          ]
        ]
      },
      "6": {
        "duration": 10.8,
        "steps": [
          [
            0,
            "Here are the concept and its everyday equivalent."
          ],
          [
            1.8,
            "This part of the concept matches this everyday example."
          ],
          [
            3.6,
            "This part of the concept matches this everyday example."
          ],
          [
            5.4,
            "This part of the concept matches this everyday example."
          ],
          [
            7.2,
            "This part of the concept matches this everyday example."
          ],
          [
            9,
            "Here are the two remaining matches."
          ]
        ]
      }
    }
  },
  "use": "To map a new concept part by part onto something familiar."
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
                "pairs": {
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
                "pairs": {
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
                "pairs": {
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
                "pairs": {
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
                "pairs": {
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
  "description": "What is it like?",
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
        "pairs": {
          "items": {
            "additionalProperties": false,
            "properties": {
              "concept": {
                "maxLength": 60,
                "minLength": 1,
                "pattern": "\\S",
                "type": "string"
              },
              "everyday": {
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
              "concept",
              "everyday"
            ],
            "type": "object"
          },
          "maxItems": 6,
          "minItems": 2,
          "type": "array"
        },
        "right": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        }
      },
      "required": [
        "left",
        "right",
        "pairs"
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
      "const": "analogy"
    }
  },
  "required": [
    "type",
    "data",
    "say"
  ],
  "title": "Analogy",
  "type": "object"
};
