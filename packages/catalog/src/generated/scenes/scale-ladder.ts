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
  "tag": "ki-scene-scale-ladder",
  "whenNotToUse": "For a single figure or two sizes of the same order.",
  "whenToUse": "To explain sizes that span orders of magnitude with a familiar reference at each rung."
};
export const descriptor: SceneDescriptor = {
  "avoid": "For a single figure or two sizes of the same order.",
  "family": "things-and-quantities",
  "fields": {
    "rungs": {
      "item": {
        "fields": {
          "illustration": {
            "enum": [
              "person",
              "house",
              "field",
              "neighborhood",
              "city"
            ],
            "kind": "text"
          },
          "label": {
            "kind": "text",
            "max": 60,
            "min": 1,
            "nonblank": true,
            "required": true,
            "target": {
              "pattern": "b{i}",
              "slot": "text"
            }
          },
          "size": {
            "kind": "text",
            "max": 60,
            "min": 1,
            "nonblank": true,
            "required": true,
            "target": {
              "pattern": "a{i}",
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
  "id": "scale-ladder",
  "name": "Scale ladder",
  "parts": [
    {
      "list": "rungs",
      "pattern": "a{i}"
    },
    {
      "list": "rungs",
      "pattern": "b{i}"
    },
    {
      "list": "rungs",
      "pattern": "q{i}"
    }
  ],
  "question": "How big is it, compared with things I know?",
  "schedule": {
    "list": "rungs",
    "profiles": {
      "2": {
        "duration": 6,
        "steps": [
          [
            0,
            "A person: one meter."
          ],
          [
            3,
            "A house: ten meters."
          ]
        ]
      },
      "3": {
        "duration": 6,
        "steps": [
          [
            0,
            "A person: one meter."
          ],
          [
            2,
            "A house: ten meters."
          ],
          [
            4,
            "A football field: a hundred meters."
          ]
        ]
      },
      "4": {
        "duration": 8,
        "steps": [
          [
            0,
            "A person: one meter."
          ],
          [
            1.8,
            "A house: ten meters."
          ],
          [
            3.6,
            "A football field: a hundred meters."
          ],
          [
            5.4,
            "A neighborhood: one kilometer."
          ]
        ]
      },
      "5": {
        "duration": 9.8,
        "steps": [
          [
            0,
            "A person: one meter."
          ],
          [
            1.8,
            "A house: ten meters."
          ],
          [
            3.6,
            "A football field: a hundred meters."
          ],
          [
            5.4,
            "A neighborhood: one kilometer."
          ],
          [
            7.2,
            "A city: ten kilometers. Each jump multiplies by ten."
          ]
        ]
      },
      "6": {
        "duration": 10.8,
        "steps": [
          [
            0,
            "A person: one meter."
          ],
          [
            1.8,
            "A house: ten meters."
          ],
          [
            3.6,
            "A football field: a hundred meters."
          ],
          [
            5.4,
            "A neighborhood: one kilometer."
          ],
          [
            7.2,
            "A city: ten kilometers. Each jump multiplies by ten."
          ],
          [
            9,
            "Zoom out to the next scale."
          ]
        ]
      }
    }
  },
  "use": "To explain sizes that span orders of magnitude with a familiar reference at each rung."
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
                "rungs": {
                  "maxItems": 2,
                  "minItems": 2
                }
              }
            },
            "say": {
              "maxItems": 2,
              "minItems": 2
            }
          }
        },
        {
          "properties": {
            "data": {
              "properties": {
                "rungs": {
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
                "rungs": {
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
                "rungs": {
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
                "rungs": {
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
  "description": "How big is it, compared with things I know?",
  "properties": {
    "data": {
      "additionalProperties": false,
      "properties": {
        "rungs": {
          "items": {
            "additionalProperties": false,
            "properties": {
              "illustration": {
                "enum": [
                  "person",
                  "house",
                  "field",
                  "neighborhood",
                  "city"
                ],
                "type": "string"
              },
              "label": {
                "maxLength": 60,
                "minLength": 1,
                "pattern": "\\S",
                "type": "string"
              },
              "size": {
                "maxLength": 60,
                "minLength": 1,
                "pattern": "\\S",
                "type": "string"
              }
            },
            "required": [
              "size",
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
        "rungs"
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
      "const": "scale-ladder"
    }
  },
  "required": [
    "type",
    "data",
    "say"
  ],
  "title": "Scale ladder",
  "type": "object"
};
