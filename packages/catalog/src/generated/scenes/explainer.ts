// GENERATED from the Animation custom elements and explainer schema.
import type { CatalogEntry } from '../../validate.js';
export const entry: CatalogEntry | undefined = {
  "description": "Plays a narrated sequence of scenes or shows its storyboard.",
  "events": {
    "ki-end": "Reports completion after the final scene holds.",
    "ki-scene-change": "Reports the zero-based scene index and type when a scene enters.",
    "ki-step": "Reports the entered scene-local step and its supplied narration."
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
      "default": "Unable to display explainer"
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
      "default": "Supply one explainer spec."
    },
    "motion": {
      "type": "enum",
      "values": [
        "auto",
        "full",
        "reduced",
        "storyboard"
      ],
      "description": "Use continuous frames, step ends or the user’s motion preference or a static storyboard.",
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
    "scene-label": {
      "type": "string",
      "description": "Scene position label with {scene} and {total} placeholders.",
      "default": "Scene {scene} of {total}"
    },
    "spec": {
      "type": "string",
      "description": "Serialized explainer spec. Takes precedence over a direct application/json script.",
      "required": true
    },
    "stage-label": {
      "type": "string",
      "description": "Override the current scene's accessible name. Defaults to its scene name.",
      "default": ""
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
  "tag": "ki-explainer",
  "whenNotToUse": "Present one mechanism in isolation with a standalone scene.",
  "whenToUse": "Present a multi-scene explanation with one playback timeline."
};
export const schema: Readonly<Record<string, unknown>> = {
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "additionalProperties": false,
  "properties": {
    "frame": {
      "additionalProperties": false,
      "properties": {
        "aspect": {
          "const": "16:9"
        },
        "fps": {
          "enum": [
            24,
            25,
            30,
            50,
            60
          ]
        }
      },
      "required": [
        "aspect",
        "fps"
      ],
      "type": "object"
    },
    "locale": {
      "$comment": "BCP 47 language tag, checked at runtime",
      "minLength": 1,
      "type": "string"
    },
    "scenes": {
      "items": {
        "oneOf": [
          {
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
                        "maxItems": 7,
                        "minItems": 7
                      }
                    }
                  }
                ]
              }
            ],
            "description": "How does it work, step by step?",
            "properties": {
              "data": {
                "additionalProperties": false,
                "properties": {
                  "items": {
                    "items": {
                      "additionalProperties": false,
                      "properties": {
                        "index": {
                          "maxLength": 60,
                          "type": "string"
                        },
                        "label": {
                          "maxLength": 60,
                          "minLength": 1,
                          "pattern": "\\S",
                          "type": "string"
                        },
                        "note": {
                          "maxLength": 60,
                          "type": "string"
                        }
                      },
                      "required": [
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
              "transition": {
                "enum": [
                  "cut",
                  "fade"
                ]
              },
              "type": {
                "const": "process"
              }
            },
            "required": [
              "type",
              "data",
              "say"
            ],
            "title": "Process",
            "type": "object"
          }
        ]
      },
      "minItems": 1,
      "type": "array"
    },
    "title": {
      "pattern": "\\S",
      "type": "string"
    }
  },
  "required": [
    "title",
    "frame",
    "scenes"
  ],
  "title": "Animation explainer",
  "type": "object"
};
