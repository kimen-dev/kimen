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
  "tag": "ki-scene-checklist",
  "whenNotToUse": "For one takeaway or a sequence of actions to perform.",
  "whenToUse": "To recap several ideas and check each item as it is said."
};
export const descriptor: SceneDescriptor = {
  "avoid": "For one takeaway or a sequence of actions to perform.",
  "family": "ideas-and-language",
  "fields": {
    "items": {
      "item": {
        "kind": "text",
        "max": 60,
        "min": 1,
        "nonblank": true,
        "target": {
          "pattern": "t{i}",
          "slot": "text"
        }
      },
      "kind": "list",
      "max": 6,
      "min": 2,
      "required": true
    },
    "title": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "h",
        "slot": "text"
      }
    }
  },
  "id": "checklist",
  "name": "Checklist and summary",
  "parts": [
    {
      "pattern": "h"
    },
    {
      "list": "items",
      "pattern": "t{i}"
    },
    {
      "list": "items",
      "pattern": "c{i}"
    },
    {
      "list": "items",
      "pattern": "k{i}"
    }
  ],
  "question": "What have we covered?",
  "schedule": {
    "list": "items",
    "profiles": {
      "2": {
        "duration": 6,
        "steps": [
          [
            0,
            "Here is what we covered."
          ],
          [
            2,
            "Here is the next takeaway."
          ],
          [
            4,
            "Here is the next takeaway."
          ]
        ]
      },
      "3": {
        "duration": 7.6,
        "steps": [
          [
            0,
            "Here is what we covered."
          ],
          [
            1.8,
            "Here is the next takeaway."
          ],
          [
            3.6,
            "Here is the next takeaway."
          ],
          [
            5.4,
            "Here is the next takeaway."
          ]
        ]
      },
      "4": {
        "duration": 8.4,
        "steps": [
          [
            0,
            "Summary: what we have seen."
          ],
          [
            1.6,
            "Questions pick the scene."
          ],
          [
            3.2,
            "Each scene moves in steps."
          ],
          [
            4.8,
            "One clock for the web and for video."
          ],
          [
            6.4,
            "And AI describes; Kimen draws."
          ]
        ]
      },
      "5": {
        "duration": 10.2,
        "steps": [
          [
            0,
            "Here is what we covered."
          ],
          [
            1.6,
            "Here is the next takeaway."
          ],
          [
            3.2,
            "Here is the next takeaway."
          ],
          [
            4.8,
            "Here is the next takeaway."
          ],
          [
            6.4,
            "Here is the next takeaway."
          ],
          [
            8,
            "Here is the next takeaway."
          ]
        ]
      },
      "6": {
        "duration": 10.8,
        "steps": [
          [
            0,
            "Here is what we covered."
          ],
          [
            1.8,
            "Here is the next takeaway."
          ],
          [
            3.6,
            "Here is the next takeaway."
          ],
          [
            5.4,
            "Here is the next takeaway."
          ],
          [
            7.2,
            "Here is the next takeaway."
          ],
          [
            9,
            "These are the last two takeaways."
          ]
        ]
      }
    }
  },
  "use": "To recap several ideas and check each item as it is said."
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
                "items": {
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
                "items": {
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
                "items": {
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
                "items": {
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
                "items": {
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
  "description": "What have we covered?",
  "properties": {
    "data": {
      "additionalProperties": false,
      "properties": {
        "items": {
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
        "title": {
          "maxLength": 60,
          "minLength": 1,
          "pattern": "\\S",
          "type": "string"
        }
      },
      "required": [
        "title",
        "items"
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
      "const": "checklist"
    }
  },
  "required": [
    "type",
    "data",
    "say"
  ],
  "title": "Checklist and summary",
  "type": "object"
};
