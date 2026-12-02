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
  "tag": "ki-scene-map",
  "whenNotToUse": "For positions that carry no meaning (Network), measured amounts or exact geography.",
  "whenToUse": "To situate named places on a schematic and follow the route between the final two."
};
export const descriptor: SceneDescriptor = {
  "avoid": "For positions that carry no meaning (Network), measured amounts or exact geography.",
  "family": "things-and-quantities",
  "fields": {
    "note": {
      "kind": "text",
      "max": 60,
      "target": {
        "pattern": "note",
        "slot": "text"
      }
    },
    "places": {
      "item": {
        "kind": "text",
        "max": 60,
        "min": 1,
        "nonblank": true
      },
      "kind": "list",
      "max": 6,
      "min": 2,
      "required": true
    }
  },
  "id": "map",
  "name": "Map",
  "parts": [
    {
      "pattern": "land"
    },
    {
      "pattern": "n"
    },
    {
      "pattern": "nt"
    },
    {
      "pattern": "c"
    },
    {
      "pattern": "ct"
    },
    {
      "pattern": "s"
    },
    {
      "pattern": "st"
    },
    {
      "pattern": "rt"
    },
    {
      "pattern": "tk"
    },
    {
      "pattern": "note"
    },
    {
      "pattern": "site1"
    },
    {
      "pattern": "site1t"
    },
    {
      "pattern": "site2"
    },
    {
      "pattern": "site2t"
    },
    {
      "pattern": "site3"
    },
    {
      "pattern": "site3t"
    },
    {
      "pattern": "site4"
    },
    {
      "pattern": "site4t"
    }
  ],
  "question": "Where are the places, and which route connects them?",
  "schedule": {
    "list": "places",
    "profiles": {
      "2": {
        "duration": 8.4,
        "steps": [
          [
            0,
            "Three sites on a map."
          ],
          [
            2,
            "The dot sizes are illustrative."
          ],
          [
            4,
            "The camera moves in on the route that matters..."
          ],
          [
            5.8,
            "...and the shipment travels from Center to South."
          ]
        ]
      },
      "3": {
        "duration": 8.6,
        "steps": [
          [
            0,
            "Three sites on a map."
          ],
          [
            2,
            "The dot sizes are illustrative."
          ],
          [
            4,
            "The camera moves in on the route that matters..."
          ],
          [
            5.8,
            "...and the shipment travels from Center to South."
          ]
        ]
      },
      "4": {
        "duration": 8.6,
        "steps": [
          [
            0,
            "Three sites on a map."
          ],
          [
            2,
            "The dot sizes are illustrative."
          ],
          [
            4,
            "The camera moves in on the route that matters..."
          ],
          [
            5.9,
            "...and the shipment travels from Center to South."
          ]
        ]
      },
      "5": {
        "duration": 8.7,
        "steps": [
          [
            0,
            "Three sites on a map."
          ],
          [
            2,
            "The dot sizes are illustrative."
          ],
          [
            4,
            "The camera moves in on the route that matters..."
          ],
          [
            6,
            "...and the shipment travels from Center to South."
          ]
        ]
      },
      "6": {
        "duration": 8.8,
        "steps": [
          [
            0,
            "Three sites on a map."
          ],
          [
            2,
            "The dot sizes are illustrative."
          ],
          [
            4,
            "The camera moves in on the route that matters..."
          ],
          [
            6,
            "...and the shipment travels from Center to South."
          ]
        ]
      }
    }
  },
  "use": "To situate named places on a schematic and follow the route between the final two."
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
                "places": {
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
                "places": {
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
                "places": {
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
                "places": {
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
                "places": {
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
    }
  ],
  "description": "Where are the places, and which route connects them?",
  "properties": {
    "data": {
      "additionalProperties": false,
      "properties": {
        "note": {
          "maxLength": 60,
          "type": "string"
        },
        "places": {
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
        "places"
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
      "const": "map"
    }
  },
  "required": [
    "type",
    "data",
    "say"
  ],
  "title": "Map",
  "type": "object"
};
