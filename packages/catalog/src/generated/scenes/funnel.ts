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
  "tag": "ki-scene-funnel",
  "whenNotToUse": "For unordered shares or for flows that split and join.",
  "whenToUse": "To show how many remain at each successive stage and where the largest loss occurs."
};
export const descriptor: SceneDescriptor = {
  "avoid": "For unordered shares or for flows that split and join.",
  "family": "mechanisms",
  "fields": {
    "drops": {
      "item": {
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
      "kind": "list",
      "max": 5,
      "min": 1,
      "required": true
    },
    "note": {
      "kind": "text",
      "max": 60,
      "target": {
        "pattern": "note",
        "slot": "text"
      }
    },
    "stages": {
      "item": {
        "fields": {
          "label": {
            "kind": "text",
            "max": 60,
            "min": 1,
            "nonblank": true,
            "required": true,
            "target": {
              "pattern": "t{i}",
              "slot": "text"
            }
          },
          "value": {
            "kind": "number",
            "min": 0,
            "required": true,
            "target": {
              "pattern": "v{i}",
              "slot": "number"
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
  "id": "funnel",
  "name": "Funnel",
  "parts": [
    {
      "list": "stages",
      "pattern": "t{i}"
    },
    {
      "list": "stages",
      "pattern": "b{i}"
    },
    {
      "list": "stages",
      "pattern": "v{i}"
    },
    {
      "list": "drops",
      "pattern": "l{i}"
    },
    {
      "pattern": "note"
    },
    {
      "pattern": "loss"
    }
  ],
  "question": "Where is it lost along the way?",
  "rules": [
    {
      "code": "drop-count",
      "kind": "list-length-offset",
      "message": "needs one drop label between each pair of stages",
      "offset": -1,
      "path": "drops",
      "source": "stages"
    },
    {
      "code": "stage-order",
      "kind": "nonincreasing",
      "message": "must not exceed the previous stage count",
      "path": "stages",
      "source": "value"
    }
  ],
  "schedule": {
    "list": "stages",
    "profiles": {
      "2": {
        "duration": 6,
        "steps": [
          [
            0,
            "The first group enters the funnel."
          ],
          [
            2,
            "See how many remain."
          ],
          [
            4,
            "Compare the largest loss in absolute terms."
          ]
        ]
      },
      "3": {
        "duration": 7.4,
        "steps": [
          [
            0,
            "The first group enters the funnel."
          ],
          [
            1.8,
            "See how many remain."
          ],
          [
            3.6,
            "See how many remain."
          ],
          [
            5.4,
            "Compare the largest loss in absolute terms."
          ]
        ]
      },
      "4": {
        "duration": 9.2,
        "steps": [
          [
            0,
            "Ten thousand visits come in at the top."
          ],
          [
            1.8,
            "2,400 sign up..."
          ],
          [
            3.6,
            "...900 become active..."
          ],
          [
            5.4,
            "...and 180 pay."
          ],
          [
            7.2,
            "The biggest loss, in people, is the first step."
          ]
        ]
      },
      "5": {
        "duration": 10.4,
        "steps": [
          [
            0,
            "The first group enters the funnel."
          ],
          [
            1.7,
            "See how many remain."
          ],
          [
            3.4,
            "See how many remain."
          ],
          [
            5.1,
            "See how many remain."
          ],
          [
            6.8,
            "See how many remain."
          ],
          [
            8.5,
            "Compare the largest loss in absolute terms."
          ]
        ]
      },
      "6": {
        "duration": 10.8,
        "steps": [
          [
            0,
            "The first group enters the funnel."
          ],
          [
            1.7,
            "See how many remain."
          ],
          [
            3.4,
            "See how many remain."
          ],
          [
            5.1,
            "See how many remain."
          ],
          [
            6.8,
            "See how many remain."
          ],
          [
            8.9,
            "Compare the largest loss in absolute terms."
          ]
        ]
      }
    }
  },
  "use": "To show how many remain at each successive stage and where the largest loss occurs."
};
export const schema: Readonly<Record<string, unknown>> = {
  "$comment": "stage-order: data.stages must not exceed the previous stage count",
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "additionalProperties": false,
  "allOf": [
    {
      "oneOf": [
        {
          "properties": {
            "data": {
              "properties": {
                "stages": {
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
                "stages": {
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
                "stages": {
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
                "stages": {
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
                "stages": {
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
    },
    {
      "oneOf": [
        {
          "properties": {
            "data": {
              "properties": {
                "drops": {
                  "maxItems": 1,
                  "minItems": 1
                },
                "stages": {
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
                "drops": {
                  "maxItems": 2,
                  "minItems": 2
                },
                "stages": {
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
                "drops": {
                  "maxItems": 3,
                  "minItems": 3
                },
                "stages": {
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
                "drops": {
                  "maxItems": 4,
                  "minItems": 4
                },
                "stages": {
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
                "drops": {
                  "maxItems": 5,
                  "minItems": 5
                },
                "stages": {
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
  "description": "Where is it lost along the way?",
  "properties": {
    "data": {
      "additionalProperties": false,
      "properties": {
        "drops": {
          "items": {
            "maxLength": 60,
            "minLength": 1,
            "pattern": "\\S",
            "type": "string"
          },
          "maxItems": 5,
          "minItems": 1,
          "type": "array"
        },
        "note": {
          "maxLength": 60,
          "type": "string"
        },
        "stages": {
          "items": {
            "additionalProperties": false,
            "properties": {
              "label": {
                "maxLength": 60,
                "minLength": 1,
                "pattern": "\\S",
                "type": "string"
              },
              "value": {
                "minimum": 0,
                "type": "number"
              }
            },
            "required": [
              "label",
              "value"
            ],
            "type": "object"
          },
          "maxItems": 6,
          "minItems": 2,
          "type": "array"
        }
      },
      "required": [
        "stages",
        "drops"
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
      "const": "funnel"
    }
  },
  "required": [
    "type",
    "data",
    "say"
  ],
  "title": "Funnel",
  "type": "object"
};
