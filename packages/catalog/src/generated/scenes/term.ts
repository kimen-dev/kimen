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
  "tag": "ki-scene-term",
  "whenNotToUse": "For a comparison with an everyday idea or an ordered process.",
  "whenToUse": "To define a term and show examples and how they relate."
};
export const descriptor: SceneDescriptor = {
  "avoid": "For a comparison with an everyday idea or an ordered process.",
  "family": "ideas-and-language",
  "fields": {
    "definition": {
      "item": {
        "kind": "text",
        "max": 60,
        "min": 1,
        "nonblank": true
      },
      "kind": "list",
      "max": 2,
      "min": 2,
      "required": true
    },
    "examples": {
      "item": {
        "kind": "text",
        "max": 60,
        "min": 1,
        "nonblank": true,
        "target": {
          "pattern": "v{i}",
          "slot": "text"
        }
      },
      "kind": "list",
      "max": 6,
      "min": 2,
      "required": true
    },
    "near": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "ck",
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
    "points": {
      "item": {
        "kind": "text",
        "max": 60,
        "min": 1,
        "nonblank": true,
        "target": {
          "pattern": "pl{i}",
          "slot": "text"
        }
      },
      "kind": "list",
      "max": 6,
      "min": 2,
      "required": true
    },
    "term": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "t",
        "slot": "text"
      }
    }
  },
  "id": "term",
  "name": "Term",
  "parts": [
    {
      "pattern": "t"
    },
    {
      "pattern": "d1"
    },
    {
      "pattern": "d2"
    },
    {
      "pattern": "fr"
    },
    {
      "list": "examples",
      "pattern": "v{i}"
    },
    {
      "list": "points",
      "pattern": "p{i}"
    },
    {
      "list": "points",
      "pattern": "pl{i}"
    },
    {
      "pattern": "lk"
    },
    {
      "pattern": "ck"
    },
    {
      "pattern": "note"
    }
  ],
  "question": "What does this word mean?",
  "rules": [
    {
      "code": "point-count",
      "kind": "list-length-offset",
      "message": "must have one point label per example",
      "offset": 0,
      "path": "points",
      "source": "examples"
    }
  ],
  "schedule": {
    "list": "examples",
    "profiles": {
      "2": {
        "duration": 8.8,
        "steps": [
          [
            0,
            "Embedding."
          ],
          [
            1.6,
            "A list of numbers that stands for the meaning of a text."
          ],
          [
            4.2,
            "Texts with similar meaning get similar numbers..."
          ],
          [
            6.4,
            "...and end up close together in space."
          ]
        ]
      },
      "3": {
        "duration": 8.8,
        "steps": [
          [
            0,
            "Embedding."
          ],
          [
            1.6,
            "A list of numbers that stands for the meaning of a text."
          ],
          [
            4.2,
            "Texts with similar meaning get similar numbers..."
          ],
          [
            6.4,
            "...and end up close together in space."
          ]
        ]
      },
      "4": {
        "duration": 8.8,
        "steps": [
          [
            0,
            "Embedding."
          ],
          [
            1.6,
            "A list of numbers that stands for the meaning of a text."
          ],
          [
            4.2,
            "Texts with similar meaning get similar numbers..."
          ],
          [
            6.4,
            "...and end up close together in space."
          ]
        ]
      },
      "5": {
        "duration": 8.8,
        "steps": [
          [
            0,
            "Embedding."
          ],
          [
            1.6,
            "A list of numbers that stands for the meaning of a text."
          ],
          [
            4.2,
            "Texts with similar meaning get similar numbers..."
          ],
          [
            6.4,
            "...and end up close together in space."
          ]
        ]
      },
      "6": {
        "duration": 8.8,
        "steps": [
          [
            0,
            "Embedding."
          ],
          [
            1.6,
            "A list of numbers that stands for the meaning of a text."
          ],
          [
            4.2,
            "Texts with similar meaning get similar numbers..."
          ],
          [
            6.4,
            "...and end up close together in space."
          ]
        ]
      }
    }
  },
  "use": "To define a term and show examples and how they relate."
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
                "examples": {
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
                "examples": {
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
                "examples": {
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
                "examples": {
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
                "examples": {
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
    },
    {
      "oneOf": [
        {
          "properties": {
            "data": {
              "properties": {
                "examples": {
                  "maxItems": 2,
                  "minItems": 2
                },
                "points": {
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
                "examples": {
                  "maxItems": 3,
                  "minItems": 3
                },
                "points": {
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
                "examples": {
                  "maxItems": 4,
                  "minItems": 4
                },
                "points": {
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
                "examples": {
                  "maxItems": 5,
                  "minItems": 5
                },
                "points": {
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
                "examples": {
                  "maxItems": 6,
                  "minItems": 6
                },
                "points": {
                  "maxItems": 6,
                  "minItems": 6
                }
              }
            }
          }
        }
      ]
    }
  ],
  "description": "What does this word mean?",
  "properties": {
    "data": {
      "additionalProperties": false,
      "properties": {
        "definition": {
          "items": {
            "maxLength": 60,
            "minLength": 1,
            "pattern": "\\S",
            "type": "string"
          },
          "maxItems": 2,
          "minItems": 2,
          "type": "array"
        },
        "examples": {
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
        "near": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        },
        "note": {
          "maxLength": 60,
          "type": "string"
        },
        "points": {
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
        "term": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        }
      },
      "required": [
        "term",
        "definition",
        "examples",
        "points",
        "near"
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
      "const": "term"
    }
  },
  "required": [
    "type",
    "data",
    "say"
  ],
  "title": "Term",
  "type": "object"
};
