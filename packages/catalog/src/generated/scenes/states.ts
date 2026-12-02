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
  "tag": "ki-scene-states",
  "whenNotToUse": "For steps that always happen in order or for branching decisions.",
  "whenToUse": "To explain named states, the events that change the active state and one possible exit."
};
export const descriptor: SceneDescriptor = {
  "avoid": "For steps that always happen in order or for branching decisions.",
  "family": "time-and-change",
  "fields": {
    "events": {
      "item": {
        "kind": "text",
        "max": 60,
        "min": 1,
        "nonblank": true,
        "required": true,
        "target": {
          "pattern": "e{i}",
          "slot": "text"
        }
      },
      "kind": "list",
      "max": 5,
      "min": 1,
      "required": true
    },
    "exit": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "sc",
        "slot": "label"
      }
    },
    "exitEvent": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "ec",
        "slot": "text"
      }
    },
    "states": {
      "item": {
        "kind": "text",
        "max": 60,
        "min": 1,
        "nonblank": true,
        "required": true,
        "target": {
          "pattern": "s{i}",
          "slot": "label"
        }
      },
      "kind": "list",
      "max": 6,
      "min": 2,
      "required": true
    }
  },
  "id": "states",
  "name": "States",
  "parts": [
    {
      "list": "states",
      "pattern": "s{i}"
    },
    {
      "list": "events",
      "pattern": "e{i}"
    },
    {
      "list": "events",
      "pattern": "a{i}"
    },
    {
      "pattern": "sc"
    },
    {
      "pattern": "c0"
    },
    {
      "pattern": "c1"
    },
    {
      "pattern": "ec"
    },
    {
      "pattern": "tk"
    }
  ],
  "question": "What states can it be in, and what moves it?",
  "rules": [
    {
      "code": "event-count",
      "kind": "list-length-offset",
      "message": "needs one event per adjacent pair of states",
      "offset": -1,
      "path": "events",
      "source": "states"
    }
  ],
  "schedule": {
    "list": "states",
    "profiles": {
      "2": {
        "duration": 6,
        "steps": [
          [
            0,
            "Start in the first state."
          ],
          [
            2.2,
            "An event changes the active state."
          ],
          [
            4.1,
            "One state stays active."
          ]
        ]
      },
      "3": {
        "duration": 7.8,
        "steps": [
          [
            0,
            "Start in the first state."
          ],
          [
            2.2,
            "An event changes the active state."
          ],
          [
            4,
            "An event changes the active state."
          ],
          [
            5.8,
            "One state stays active."
          ]
        ]
      },
      "4": {
        "duration": 9.6,
        "steps": [
          [
            0,
            "An order goes through several states."
          ],
          [
            2.2,
            "On payment, it moves from Created to Paid."
          ],
          [
            4,
            "Leaving the warehouse, to Shipped."
          ],
          [
            5.8,
            "And on arrival, to Delivered."
          ],
          [
            7.6,
            "Only one state is active at a time."
          ]
        ]
      },
      "5": {
        "duration": 10.7,
        "steps": [
          [
            0,
            "Start in the first state."
          ],
          [
            2,
            "An event changes the active state."
          ],
          [
            3.7,
            "An event changes the active state."
          ],
          [
            5.4,
            "An event changes the active state."
          ],
          [
            7.1,
            "An event changes the active state."
          ],
          [
            8.8,
            "One state stays active."
          ]
        ]
      },
      "6": {
        "duration": 11,
        "steps": [
          [
            0,
            "Start in the first state."
          ],
          [
            2,
            "An event changes the active state."
          ],
          [
            3.7,
            "An event changes the active state."
          ],
          [
            5.4,
            "An event changes the active state."
          ],
          [
            7.1,
            "An event changes the active state."
          ],
          [
            9.1,
            "One state stays active."
          ]
        ]
      }
    }
  },
  "use": "To explain named states, the events that change the active state and one possible exit."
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
                "states": {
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
                "states": {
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
                "states": {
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
                "states": {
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
                "states": {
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
                "events": {
                  "maxItems": 1,
                  "minItems": 1
                },
                "states": {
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
                "events": {
                  "maxItems": 2,
                  "minItems": 2
                },
                "states": {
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
                "events": {
                  "maxItems": 3,
                  "minItems": 3
                },
                "states": {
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
                "events": {
                  "maxItems": 4,
                  "minItems": 4
                },
                "states": {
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
                "events": {
                  "maxItems": 5,
                  "minItems": 5
                },
                "states": {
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
  "description": "What states can it be in, and what moves it?",
  "properties": {
    "data": {
      "additionalProperties": false,
      "properties": {
        "events": {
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
        "exit": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        },
        "exitEvent": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        },
        "states": {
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
        "states",
        "events",
        "exit",
        "exitEvent"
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
      "const": "states"
    }
  },
  "required": [
    "type",
    "data",
    "say"
  ],
  "title": "States",
  "type": "object"
};
