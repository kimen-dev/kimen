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
  "tag": "ki-scene-unit-chart",
  "whenNotToUse": "For very large totals or shares that do not represent individual units.",
  "whenToUse": "To show a proportion as equal units that can be counted."
};
export const descriptor: SceneDescriptor = {
  "avoid": "For very large totals or shares that do not represent individual units.",
  "family": "things-and-quantities",
  "fields": {
    "marked": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "t1",
        "slot": "text"
      }
    },
    "markedCount": {
      "kind": "integer",
      "max": 39,
      "min": 1,
      "required": true
    },
    "rest": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "t2",
        "slot": "text"
      }
    },
    "total": {
      "kind": "integer",
      "max": 40,
      "min": 2,
      "required": true
    }
  },
  "id": "unit-chart",
  "name": "Unit chart",
  "parts": [
    {
      "pattern": "t1"
    },
    {
      "pattern": "t2"
    }
  ],
  "question": "How many out of how many?",
  "rules": [
    {
      "code": "marked-count",
      "kind": "number-max-offset",
      "message": "must be less than data.total",
      "offset": -1,
      "path": "markedCount",
      "source": "total"
    }
  ],
  "schedule": {
    "profile": {
      "duration": 9,
      "steps": [
        [
          0,
          "Picture 40 people."
        ],
        [
          2.2,
          "One in four picks option A."
        ],
        [
          4.4,
          "Grouped, they count at a glance: 10."
        ],
        [
          6.8,
          "Repeating equal units, instead of growing one, lets you count them."
        ]
      ]
    }
  },
  "use": "To show a proportion as equal units that can be counted."
};
export const schema: Readonly<Record<string, unknown>> = {
  "$comment": "marked-count: data.markedCount must be less than data.total",
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "additionalProperties": false,
  "allOf": [
    {
      "if": {
        "properties": {
          "data": {
            "properties": {
              "total": {
                "const": 2
              }
            }
          }
        }
      },
      "then": {
        "properties": {
          "data": {
            "properties": {
              "markedCount": {
                "maximum": 1
              }
            }
          }
        }
      }
    },
    {
      "if": {
        "properties": {
          "data": {
            "properties": {
              "total": {
                "const": 3
              }
            }
          }
        }
      },
      "then": {
        "properties": {
          "data": {
            "properties": {
              "markedCount": {
                "maximum": 2
              }
            }
          }
        }
      }
    },
    {
      "if": {
        "properties": {
          "data": {
            "properties": {
              "total": {
                "const": 4
              }
            }
          }
        }
      },
      "then": {
        "properties": {
          "data": {
            "properties": {
              "markedCount": {
                "maximum": 3
              }
            }
          }
        }
      }
    },
    {
      "if": {
        "properties": {
          "data": {
            "properties": {
              "total": {
                "const": 5
              }
            }
          }
        }
      },
      "then": {
        "properties": {
          "data": {
            "properties": {
              "markedCount": {
                "maximum": 4
              }
            }
          }
        }
      }
    },
    {
      "if": {
        "properties": {
          "data": {
            "properties": {
              "total": {
                "const": 6
              }
            }
          }
        }
      },
      "then": {
        "properties": {
          "data": {
            "properties": {
              "markedCount": {
                "maximum": 5
              }
            }
          }
        }
      }
    },
    {
      "if": {
        "properties": {
          "data": {
            "properties": {
              "total": {
                "const": 7
              }
            }
          }
        }
      },
      "then": {
        "properties": {
          "data": {
            "properties": {
              "markedCount": {
                "maximum": 6
              }
            }
          }
        }
      }
    },
    {
      "if": {
        "properties": {
          "data": {
            "properties": {
              "total": {
                "const": 8
              }
            }
          }
        }
      },
      "then": {
        "properties": {
          "data": {
            "properties": {
              "markedCount": {
                "maximum": 7
              }
            }
          }
        }
      }
    },
    {
      "if": {
        "properties": {
          "data": {
            "properties": {
              "total": {
                "const": 9
              }
            }
          }
        }
      },
      "then": {
        "properties": {
          "data": {
            "properties": {
              "markedCount": {
                "maximum": 8
              }
            }
          }
        }
      }
    },
    {
      "if": {
        "properties": {
          "data": {
            "properties": {
              "total": {
                "const": 10
              }
            }
          }
        }
      },
      "then": {
        "properties": {
          "data": {
            "properties": {
              "markedCount": {
                "maximum": 9
              }
            }
          }
        }
      }
    },
    {
      "if": {
        "properties": {
          "data": {
            "properties": {
              "total": {
                "const": 11
              }
            }
          }
        }
      },
      "then": {
        "properties": {
          "data": {
            "properties": {
              "markedCount": {
                "maximum": 10
              }
            }
          }
        }
      }
    },
    {
      "if": {
        "properties": {
          "data": {
            "properties": {
              "total": {
                "const": 12
              }
            }
          }
        }
      },
      "then": {
        "properties": {
          "data": {
            "properties": {
              "markedCount": {
                "maximum": 11
              }
            }
          }
        }
      }
    },
    {
      "if": {
        "properties": {
          "data": {
            "properties": {
              "total": {
                "const": 13
              }
            }
          }
        }
      },
      "then": {
        "properties": {
          "data": {
            "properties": {
              "markedCount": {
                "maximum": 12
              }
            }
          }
        }
      }
    },
    {
      "if": {
        "properties": {
          "data": {
            "properties": {
              "total": {
                "const": 14
              }
            }
          }
        }
      },
      "then": {
        "properties": {
          "data": {
            "properties": {
              "markedCount": {
                "maximum": 13
              }
            }
          }
        }
      }
    },
    {
      "if": {
        "properties": {
          "data": {
            "properties": {
              "total": {
                "const": 15
              }
            }
          }
        }
      },
      "then": {
        "properties": {
          "data": {
            "properties": {
              "markedCount": {
                "maximum": 14
              }
            }
          }
        }
      }
    },
    {
      "if": {
        "properties": {
          "data": {
            "properties": {
              "total": {
                "const": 16
              }
            }
          }
        }
      },
      "then": {
        "properties": {
          "data": {
            "properties": {
              "markedCount": {
                "maximum": 15
              }
            }
          }
        }
      }
    },
    {
      "if": {
        "properties": {
          "data": {
            "properties": {
              "total": {
                "const": 17
              }
            }
          }
        }
      },
      "then": {
        "properties": {
          "data": {
            "properties": {
              "markedCount": {
                "maximum": 16
              }
            }
          }
        }
      }
    },
    {
      "if": {
        "properties": {
          "data": {
            "properties": {
              "total": {
                "const": 18
              }
            }
          }
        }
      },
      "then": {
        "properties": {
          "data": {
            "properties": {
              "markedCount": {
                "maximum": 17
              }
            }
          }
        }
      }
    },
    {
      "if": {
        "properties": {
          "data": {
            "properties": {
              "total": {
                "const": 19
              }
            }
          }
        }
      },
      "then": {
        "properties": {
          "data": {
            "properties": {
              "markedCount": {
                "maximum": 18
              }
            }
          }
        }
      }
    },
    {
      "if": {
        "properties": {
          "data": {
            "properties": {
              "total": {
                "const": 20
              }
            }
          }
        }
      },
      "then": {
        "properties": {
          "data": {
            "properties": {
              "markedCount": {
                "maximum": 19
              }
            }
          }
        }
      }
    },
    {
      "if": {
        "properties": {
          "data": {
            "properties": {
              "total": {
                "const": 21
              }
            }
          }
        }
      },
      "then": {
        "properties": {
          "data": {
            "properties": {
              "markedCount": {
                "maximum": 20
              }
            }
          }
        }
      }
    },
    {
      "if": {
        "properties": {
          "data": {
            "properties": {
              "total": {
                "const": 22
              }
            }
          }
        }
      },
      "then": {
        "properties": {
          "data": {
            "properties": {
              "markedCount": {
                "maximum": 21
              }
            }
          }
        }
      }
    },
    {
      "if": {
        "properties": {
          "data": {
            "properties": {
              "total": {
                "const": 23
              }
            }
          }
        }
      },
      "then": {
        "properties": {
          "data": {
            "properties": {
              "markedCount": {
                "maximum": 22
              }
            }
          }
        }
      }
    },
    {
      "if": {
        "properties": {
          "data": {
            "properties": {
              "total": {
                "const": 24
              }
            }
          }
        }
      },
      "then": {
        "properties": {
          "data": {
            "properties": {
              "markedCount": {
                "maximum": 23
              }
            }
          }
        }
      }
    },
    {
      "if": {
        "properties": {
          "data": {
            "properties": {
              "total": {
                "const": 25
              }
            }
          }
        }
      },
      "then": {
        "properties": {
          "data": {
            "properties": {
              "markedCount": {
                "maximum": 24
              }
            }
          }
        }
      }
    },
    {
      "if": {
        "properties": {
          "data": {
            "properties": {
              "total": {
                "const": 26
              }
            }
          }
        }
      },
      "then": {
        "properties": {
          "data": {
            "properties": {
              "markedCount": {
                "maximum": 25
              }
            }
          }
        }
      }
    },
    {
      "if": {
        "properties": {
          "data": {
            "properties": {
              "total": {
                "const": 27
              }
            }
          }
        }
      },
      "then": {
        "properties": {
          "data": {
            "properties": {
              "markedCount": {
                "maximum": 26
              }
            }
          }
        }
      }
    },
    {
      "if": {
        "properties": {
          "data": {
            "properties": {
              "total": {
                "const": 28
              }
            }
          }
        }
      },
      "then": {
        "properties": {
          "data": {
            "properties": {
              "markedCount": {
                "maximum": 27
              }
            }
          }
        }
      }
    },
    {
      "if": {
        "properties": {
          "data": {
            "properties": {
              "total": {
                "const": 29
              }
            }
          }
        }
      },
      "then": {
        "properties": {
          "data": {
            "properties": {
              "markedCount": {
                "maximum": 28
              }
            }
          }
        }
      }
    },
    {
      "if": {
        "properties": {
          "data": {
            "properties": {
              "total": {
                "const": 30
              }
            }
          }
        }
      },
      "then": {
        "properties": {
          "data": {
            "properties": {
              "markedCount": {
                "maximum": 29
              }
            }
          }
        }
      }
    },
    {
      "if": {
        "properties": {
          "data": {
            "properties": {
              "total": {
                "const": 31
              }
            }
          }
        }
      },
      "then": {
        "properties": {
          "data": {
            "properties": {
              "markedCount": {
                "maximum": 30
              }
            }
          }
        }
      }
    },
    {
      "if": {
        "properties": {
          "data": {
            "properties": {
              "total": {
                "const": 32
              }
            }
          }
        }
      },
      "then": {
        "properties": {
          "data": {
            "properties": {
              "markedCount": {
                "maximum": 31
              }
            }
          }
        }
      }
    },
    {
      "if": {
        "properties": {
          "data": {
            "properties": {
              "total": {
                "const": 33
              }
            }
          }
        }
      },
      "then": {
        "properties": {
          "data": {
            "properties": {
              "markedCount": {
                "maximum": 32
              }
            }
          }
        }
      }
    },
    {
      "if": {
        "properties": {
          "data": {
            "properties": {
              "total": {
                "const": 34
              }
            }
          }
        }
      },
      "then": {
        "properties": {
          "data": {
            "properties": {
              "markedCount": {
                "maximum": 33
              }
            }
          }
        }
      }
    },
    {
      "if": {
        "properties": {
          "data": {
            "properties": {
              "total": {
                "const": 35
              }
            }
          }
        }
      },
      "then": {
        "properties": {
          "data": {
            "properties": {
              "markedCount": {
                "maximum": 34
              }
            }
          }
        }
      }
    },
    {
      "if": {
        "properties": {
          "data": {
            "properties": {
              "total": {
                "const": 36
              }
            }
          }
        }
      },
      "then": {
        "properties": {
          "data": {
            "properties": {
              "markedCount": {
                "maximum": 35
              }
            }
          }
        }
      }
    },
    {
      "if": {
        "properties": {
          "data": {
            "properties": {
              "total": {
                "const": 37
              }
            }
          }
        }
      },
      "then": {
        "properties": {
          "data": {
            "properties": {
              "markedCount": {
                "maximum": 36
              }
            }
          }
        }
      }
    },
    {
      "if": {
        "properties": {
          "data": {
            "properties": {
              "total": {
                "const": 38
              }
            }
          }
        }
      },
      "then": {
        "properties": {
          "data": {
            "properties": {
              "markedCount": {
                "maximum": 37
              }
            }
          }
        }
      }
    },
    {
      "if": {
        "properties": {
          "data": {
            "properties": {
              "total": {
                "const": 39
              }
            }
          }
        }
      },
      "then": {
        "properties": {
          "data": {
            "properties": {
              "markedCount": {
                "maximum": 38
              }
            }
          }
        }
      }
    }
  ],
  "description": "How many out of how many?",
  "properties": {
    "data": {
      "additionalProperties": false,
      "properties": {
        "marked": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        },
        "markedCount": {
          "maximum": 39,
          "minimum": 1,
          "type": "integer"
        },
        "rest": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        },
        "total": {
          "maximum": 40,
          "minimum": 2,
          "type": "integer"
        }
      },
      "required": [
        "marked",
        "rest",
        "total",
        "markedCount"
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
      "const": "unit-chart"
    }
  },
  "required": [
    "type",
    "data",
    "say"
  ],
  "title": "Unit chart",
  "type": "object"
};
