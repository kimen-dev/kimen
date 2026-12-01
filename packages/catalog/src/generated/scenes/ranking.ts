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
        "reduced"
      ],
      "description": "Use continuous frames, step ends or the user’s motion preference.",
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
  "tag": "ki-scene-ranking",
  "whenNotToUse": "Use versus to compare two options by criteria or part-whole to explain shares of a total.",
  "whenToUse": "To show a scoreboard, its updated values and how the rows reorder."
};
export const descriptor: SceneDescriptor = {
  "avoid": "Use versus to compare two options by criteria or part-whole to explain shares of a total.",
  "family": "compare-and-compose",
  "fields": {
    "note": {
      "kind": "text",
      "max": 60,
      "target": {
        "pattern": "note",
        "slot": "text"
      }
    },
    "rows": {
      "item": {
        "kind": "text",
        "max": 60,
        "min": 1,
        "nonblank": true,
        "target": {
          "pattern": "n{i}",
          "slot": "text"
        }
      },
      "kind": "list",
      "max": 5,
      "min": 2,
      "required": true
    },
    "values": {
      "fields": {
        "after": {
          "item": {
            "kind": "integer",
            "max": 999999,
            "min": 0,
            "target": {
              "pattern": "v{i}",
              "slot": "number"
            }
          },
          "kind": "list",
          "max": 5,
          "min": 2,
          "required": true
        },
        "before": {
          "item": {
            "kind": "integer",
            "max": 999999,
            "min": 0,
            "target": {
              "pattern": "v{i}",
              "slot": "number"
            }
          },
          "kind": "list",
          "max": 5,
          "min": 2,
          "required": true
        }
      },
      "kind": "object"
    }
  },
  "id": "ranking",
  "name": "Ranking",
  "parts": [
    {
      "list": "rows",
      "pattern": "n{i}"
    },
    {
      "list": "rows",
      "pattern": "b{i}"
    },
    {
      "list": "rows",
      "pattern": "v{i}"
    },
    {
      "pattern": "note"
    }
  ],
  "question": "Who comes first, and how did the order change?",
  "rules": [
    {
      "code": "score-count",
      "kind": "list-length-offset",
      "message": "must contain one score per row",
      "offset": 0,
      "path": "values.before",
      "source": "rows"
    },
    {
      "code": "score-count",
      "kind": "list-length-offset",
      "message": "must contain one score per row",
      "offset": 0,
      "path": "values.after",
      "source": "rows"
    }
  ],
  "schedule": {
    "profile": {
      "duration": 8.8,
      "steps": [
        [
          0,
          "Meet the teams in their starting order."
        ],
        [
          2.4,
          "A round goes by and the scores change."
        ],
        [
          4.6,
          "The table reorders by the new scores."
        ],
        [
          6.8,
          "Follow the row that gained the most places."
        ]
      ]
    }
  },
  "use": "To show a scoreboard, its updated values and how the rows reorder."
};
export const schema: Readonly<Record<string, unknown>> = {
  "$comment": "",
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "additionalProperties": false,
  "allOf": [
    {
      "if": {
        "properties": {
          "data": {
            "allOf": [
              {
                "properties": {
                  "values": {
                    "required": [
                      "before"
                    ]
                  }
                },
                "required": [
                  "values"
                ]
              }
            ]
          }
        }
      },
      "then": {
        "oneOf": [
          {
            "properties": {
              "data": {
                "properties": {
                  "rows": {
                    "maxItems": 2,
                    "minItems": 2
                  },
                  "values": {
                    "properties": {
                      "before": {
                        "maxItems": 2,
                        "minItems": 2
                      }
                    }
                  }
                }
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
                  },
                  "values": {
                    "properties": {
                      "before": {
                        "maxItems": 3,
                        "minItems": 3
                      }
                    }
                  }
                }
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
                  },
                  "values": {
                    "properties": {
                      "before": {
                        "maxItems": 4,
                        "minItems": 4
                      }
                    }
                  }
                }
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
                  },
                  "values": {
                    "properties": {
                      "before": {
                        "maxItems": 5,
                        "minItems": 5
                      }
                    }
                  }
                }
              }
            }
          }
        ]
      }
    },
    {
      "if": {
        "properties": {
          "data": {
            "allOf": [
              {
                "properties": {
                  "values": {
                    "required": [
                      "after"
                    ]
                  }
                },
                "required": [
                  "values"
                ]
              }
            ]
          }
        }
      },
      "then": {
        "oneOf": [
          {
            "properties": {
              "data": {
                "properties": {
                  "rows": {
                    "maxItems": 2,
                    "minItems": 2
                  },
                  "values": {
                    "properties": {
                      "after": {
                        "maxItems": 2,
                        "minItems": 2
                      }
                    }
                  }
                }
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
                  },
                  "values": {
                    "properties": {
                      "after": {
                        "maxItems": 3,
                        "minItems": 3
                      }
                    }
                  }
                }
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
                  },
                  "values": {
                    "properties": {
                      "after": {
                        "maxItems": 4,
                        "minItems": 4
                      }
                    }
                  }
                }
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
                  },
                  "values": {
                    "properties": {
                      "after": {
                        "maxItems": 5,
                        "minItems": 5
                      }
                    }
                  }
                }
              }
            }
          }
        ]
      }
    }
  ],
  "description": "Who comes first, and how did the order change?",
  "properties": {
    "data": {
      "additionalProperties": false,
      "properties": {
        "note": {
          "maxLength": 60,
          "type": "string"
        },
        "rows": {
          "items": {
            "maxLength": 60,
            "minLength": 1,
            "pattern": "\\S",
            "type": "string"
          },
          "maxItems": 5,
          "minItems": 2,
          "type": "array"
        },
        "values": {
          "additionalProperties": false,
          "properties": {
            "after": {
              "items": {
                "maximum": 999999,
                "minimum": 0,
                "type": "integer"
              },
              "maxItems": 5,
              "minItems": 2,
              "type": "array"
            },
            "before": {
              "items": {
                "maximum": 999999,
                "minimum": 0,
                "type": "integer"
              },
              "maxItems": 5,
              "minItems": 2,
              "type": "array"
            }
          },
          "required": [
            "before",
            "after"
          ],
          "type": "object"
        }
      },
      "required": [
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
      "maxItems": 4,
      "minItems": 4,
      "type": "array"
    },
    "type": {
      "const": "ranking"
    }
  },
  "required": [
    "type",
    "data",
    "say"
  ],
  "title": "Ranking",
  "type": "object"
};
