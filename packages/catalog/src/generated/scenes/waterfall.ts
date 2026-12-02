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
  "tag": "ki-scene-waterfall",
  "whenNotToUse": "For shares of one total or a series measured over many periods.",
  "whenToUse": "To explain how signed contributions connect a start total and an end total."
};
export const descriptor: SceneDescriptor = {
  "avoid": "For shares of one total or a series measured over many periods.",
  "family": "compare-and-compose",
  "fields": {
    "bars": {
      "item": {
        "fields": {
          "label": {
            "kind": "text",
            "max": 60,
            "min": 1,
            "nonblank": true,
            "required": true,
            "target": {
              "pattern": "n{i}",
              "slot": "text"
            }
          },
          "value": {
            "kind": "text",
            "max": 60,
            "min": 1,
            "nonblank": true,
            "required": true,
            "target": {
              "pattern": "v{i}",
              "slot": "text"
            }
          }
        },
        "kind": "object"
      },
      "kind": "list",
      "max": 6,
      "min": 3,
      "required": true
    },
    "note": {
      "kind": "text",
      "max": 60,
      "target": {
        "pattern": "note",
        "slot": "text"
      }
    }
  },
  "id": "waterfall",
  "name": "Waterfall",
  "parts": [
    {
      "list": "bars",
      "pattern": "b{i}"
    },
    {
      "list": "bars",
      "pattern": "n{i}"
    },
    {
      "list": "bars",
      "pattern": "v{i}"
    },
    {
      "list": "bars",
      "offset": -1,
      "pattern": "c{i}"
    },
    {
      "pattern": "ax"
    },
    {
      "pattern": "note"
    }
  ],
  "quantityRules": [
    {
      "code": "end-total",
      "field": "value",
      "kind": "waterfall-total",
      "message": "must equal the starting total plus the signed changes",
      "path": "bars"
    }
  ],
  "question": "What took it from here to there?",
  "schedule": {
    "list": "bars",
    "profiles": {
      "3": {
        "duration": 6.4,
        "steps": [
          [
            0,
            "Read the starting total."
          ],
          [
            2,
            "The running total changes."
          ],
          [
            4,
            "The signed changes explain the ending total."
          ]
        ]
      },
      "4": {
        "duration": 8.4,
        "steps": [
          [
            0,
            "Read the starting total."
          ],
          [
            2,
            "The running total changes."
          ],
          [
            4.1,
            "The running total changes."
          ],
          [
            6.2,
            "The signed changes explain the ending total."
          ]
        ]
      },
      "5": {
        "duration": 9.4,
        "steps": [
          [
            0,
            "Read the starting total."
          ],
          [
            1.8,
            "The running total changes."
          ],
          [
            3.6,
            "The running total changes."
          ],
          [
            5.4,
            "The running total changes."
          ],
          [
            7.2,
            "The signed changes explain the ending total."
          ]
        ]
      },
      "6": {
        "duration": 8.8,
        "steps": [
          [
            0,
            "January closes with 100 thousand in revenue."
          ],
          [
            1.8,
            "New customers add 30..."
          ],
          [
            3.4,
            "...churn takes away 15..."
          ],
          [
            5,
            "...the price rise adds 10 and refunds take away 5."
          ],
          [
            6.6,
            "February closes at 120: each bar explains part of the change."
          ]
        ]
      }
    }
  },
  "use": "To explain how signed contributions connect a start total and an end total."
};
export const schema: Readonly<Record<string, unknown>> = {
  "$comment": "end-total: data.bars must equal the starting total plus the signed changes",
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "additionalProperties": false,
  "allOf": [
    {
      "oneOf": [
        {
          "properties": {
            "data": {
              "properties": {
                "bars": {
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
                "bars": {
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
                "bars": {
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
                "bars": {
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
        }
      ]
    },
    {
      "properties": {
        "data": {
          "properties": {
            "bars": {
              "items": {
                "properties": {
                  "value": {
                    "pattern": "^[+−-]?[0-9]+(?:\\.[0-9]+)?$"
                  }
                }
              },
              "oneOf": [
                {
                  "maxItems": 3,
                  "minItems": 3,
                  "prefixItems": [
                    {},
                    {
                      "properties": {
                        "value": {
                          "pattern": "^[+−-][0-9]+(?:\\.[0-9]+)?$"
                        }
                      }
                    }
                  ]
                },
                {
                  "maxItems": 4,
                  "minItems": 4,
                  "prefixItems": [
                    {},
                    {
                      "properties": {
                        "value": {
                          "pattern": "^[+−-][0-9]+(?:\\.[0-9]+)?$"
                        }
                      }
                    },
                    {
                      "properties": {
                        "value": {
                          "pattern": "^[+−-][0-9]+(?:\\.[0-9]+)?$"
                        }
                      }
                    }
                  ]
                },
                {
                  "maxItems": 5,
                  "minItems": 5,
                  "prefixItems": [
                    {},
                    {
                      "properties": {
                        "value": {
                          "pattern": "^[+−-][0-9]+(?:\\.[0-9]+)?$"
                        }
                      }
                    },
                    {
                      "properties": {
                        "value": {
                          "pattern": "^[+−-][0-9]+(?:\\.[0-9]+)?$"
                        }
                      }
                    },
                    {
                      "properties": {
                        "value": {
                          "pattern": "^[+−-][0-9]+(?:\\.[0-9]+)?$"
                        }
                      }
                    }
                  ]
                },
                {
                  "maxItems": 6,
                  "minItems": 6,
                  "prefixItems": [
                    {},
                    {
                      "properties": {
                        "value": {
                          "pattern": "^[+−-][0-9]+(?:\\.[0-9]+)?$"
                        }
                      }
                    },
                    {
                      "properties": {
                        "value": {
                          "pattern": "^[+−-][0-9]+(?:\\.[0-9]+)?$"
                        }
                      }
                    },
                    {
                      "properties": {
                        "value": {
                          "pattern": "^[+−-][0-9]+(?:\\.[0-9]+)?$"
                        }
                      }
                    },
                    {
                      "properties": {
                        "value": {
                          "pattern": "^[+−-][0-9]+(?:\\.[0-9]+)?$"
                        }
                      }
                    }
                  ]
                }
              ]
            }
          }
        }
      }
    }
  ],
  "description": "What took it from here to there?",
  "properties": {
    "data": {
      "additionalProperties": false,
      "properties": {
        "bars": {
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
                "maxLength": 60,
                "minLength": 1,
                "pattern": "\\S",
                "type": "string"
              }
            },
            "required": [
              "label",
              "value"
            ],
            "type": "object"
          },
          "maxItems": 6,
          "minItems": 3,
          "type": "array"
        },
        "note": {
          "maxLength": 60,
          "type": "string"
        }
      },
      "required": [
        "bars"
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
      "const": "waterfall"
    }
  },
  "required": [
    "type",
    "data",
    "say"
  ],
  "title": "Waterfall",
  "type": "object"
};
