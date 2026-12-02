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
  "tag": "ki-scene-timeline",
  "whenNotToUse": "For steps without dates or for values measured over time.",
  "whenToUse": "To explain dated events on a linear axis with a moving playhead and a named era."
};
export const descriptor: SceneDescriptor = {
  "avoid": "For steps without dates or for values measured over time.",
  "family": "time-and-change",
  "fields": {
    "era": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "era-t",
        "slot": "text"
      }
    },
    "events": {
      "item": {
        "fields": {
          "label": {
            "kind": "text",
            "max": 60,
            "min": 1,
            "nonblank": true,
            "required": true,
            "target": {
              "pattern": "event{i}",
              "slot": "text"
            }
          },
          "year": {
            "kind": "text",
            "max": 60,
            "min": 1,
            "nonblank": true,
            "required": true,
            "target": {
              "pattern": "date{i}",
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
    },
    "ticks": {
      "item": {
        "kind": "text",
        "max": 60,
        "min": 1,
        "nonblank": true,
        "required": true,
        "target": {
          "pattern": "y{i}",
          "slot": "text"
        }
      },
      "kind": "list",
      "max": 6,
      "min": 2,
      "required": true
    }
  },
  "id": "timeline",
  "name": "Timeline",
  "parts": [
    {
      "list": "ticks",
      "pattern": "y{i}"
    },
    {
      "list": "ticks",
      "pattern": "tick{i}"
    },
    {
      "list": "events",
      "pattern": "m{i}"
    },
    {
      "list": "events",
      "pattern": "k{i}"
    },
    {
      "list": "events",
      "pattern": "date{i}"
    },
    {
      "list": "events",
      "pattern": "event{i}"
    },
    {
      "pattern": "ax"
    },
    {
      "pattern": "era"
    },
    {
      "pattern": "era-t"
    },
    {
      "pattern": "era-leader"
    },
    {
      "pattern": "ph"
    }
  ],
  "quantityRules": [
    {
      "code": "tick-order",
      "kind": "increasing-years",
      "message": "must be later than the previous tick year",
      "path": "ticks"
    },
    {
      "code": "event-order",
      "field": "year",
      "kind": "increasing-years",
      "message": "must be later than the previous event year",
      "path": "events"
    }
  ],
  "question": "When did it happen?",
  "schedule": {
    "list": "events",
    "profiles": {
      "2": {
        "duration": 6.6,
        "steps": [
          [
            0,
            "Read from the beginning of the timeline."
          ],
          [
            2,
            "The playhead reaches the next milestones."
          ],
          [
            4.3,
            "The playhead reaches the next milestones."
          ]
        ]
      },
      "3": {
        "duration": 7.4,
        "steps": [
          [
            0,
            "Read from the beginning of the timeline."
          ],
          [
            2,
            "The playhead reaches the next milestones."
          ],
          [
            4.5,
            "The playhead reaches the next milestones."
          ]
        ]
      },
      "4": {
        "duration": 9,
        "steps": [
          [
            0,
            "Read from the beginning of the timeline."
          ],
          [
            2,
            "The playhead reaches the next milestones."
          ],
          [
            4.4,
            "The playhead reaches the next milestones."
          ],
          [
            6.8,
            "The playhead reaches the next milestones."
          ]
        ]
      },
      "5": {
        "duration": 9.2,
        "steps": [
          [
            0,
            "A timeline: the playhead moves year by year."
          ],
          [
            2,
            "1991: the first website. 1995: JavaScript arrives."
          ],
          [
            4.4,
            "2005: Ajax. 2007: the iPhone opens the mobile web."
          ],
          [
            6.8,
            "2014: HTML5 becomes a W3C recommendation."
          ]
        ]
      },
      "6": {
        "duration": 9.4,
        "steps": [
          [
            0,
            "Read from the beginning of the timeline."
          ],
          [
            2,
            "The playhead reaches the next milestones."
          ],
          [
            4.4,
            "The playhead reaches the next milestones."
          ],
          [
            6.8,
            "The playhead reaches the next milestones."
          ]
        ]
      }
    }
  },
  "use": "To explain dated events on a linear axis with a moving playhead and a named era."
};
export const schema: Readonly<Record<string, unknown>> = {
  "$comment": "tick-order: data.ticks must be later than the previous tick year\nevent-order: data.events must be later than the previous event year",
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "additionalProperties": false,
  "allOf": [
    {
      "oneOf": [
        {
          "properties": {
            "data": {
              "properties": {
                "events": {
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
                "events": {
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
                "events": {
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
                "events": {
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
                "events": {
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
      "properties": {
        "data": {
          "properties": {
            "ticks": {
              "items": {
                "pattern": "^-?[0-9]+$"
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
            "events": {
              "items": {
                "properties": {
                  "year": {
                    "pattern": "^-?[0-9]+$"
                  }
                }
              }
            }
          }
        }
      }
    }
  ],
  "description": "When did it happen?",
  "properties": {
    "data": {
      "additionalProperties": false,
      "properties": {
        "era": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        },
        "events": {
          "items": {
            "additionalProperties": false,
            "properties": {
              "label": {
                "maxLength": 60,
                "minLength": 1,
                "pattern": "\\S",
                "type": "string"
              },
              "year": {
                "maxLength": 60,
                "minLength": 1,
                "pattern": "\\S",
                "type": "string"
              }
            },
            "required": [
              "year",
              "label"
            ],
            "type": "object"
          },
          "maxItems": 6,
          "minItems": 2,
          "type": "array"
        },
        "ticks": {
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
        "ticks",
        "era",
        "events"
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
      "const": "timeline"
    }
  },
  "required": [
    "type",
    "data",
    "say"
  ],
  "title": "Timeline",
  "type": "object"
};
