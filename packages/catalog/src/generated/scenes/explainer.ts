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
            "description": "How does an agent use tools?",
            "properties": {
              "data": {
                "additionalProperties": false,
                "properties": {
                  "answer": {
                    "maxLength": 60,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "ask": {
                    "maxLength": 60,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "call": {
                    "maxLength": 60,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "callTitle": {
                    "maxLength": 60,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "model": {
                    "maxLength": 60,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "note": {
                    "maxLength": 60,
                    "type": "string"
                  },
                  "result": {
                    "maxLength": 60,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "resultTitle": {
                    "maxLength": 60,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "tool": {
                    "maxLength": 60,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "verbs": {
                    "items": {
                      "maxLength": 60,
                      "pattern": "\\S",
                      "type": "string"
                    },
                    "maxItems": 2,
                    "minItems": 2,
                    "type": "array"
                  }
                },
                "required": [
                  "ask",
                  "model",
                  "tool",
                  "callTitle",
                  "call",
                  "resultTitle",
                  "result",
                  "answer",
                  "verbs"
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
              "transition": {
                "enum": [
                  "cut",
                  "fade"
                ]
              },
              "type": {
                "const": "agent-loop"
              }
            },
            "required": [
              "type",
              "data",
              "say"
            ],
            "title": "Agent loop",
            "type": "object"
          },
          {
            "$comment": "",
            "$schema": "https://json-schema.org/draft/2020-12/schema",
            "additionalProperties": false,
            "description": "What comes out of many simple rules?",
            "properties": {
              "data": {
                "additionalProperties": false,
                "properties": {
                  "chart": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "legend": {
                    "items": {
                      "maxLength": 60,
                      "minLength": 1,
                      "pattern": "\\S",
                      "type": "string"
                    },
                    "maxItems": 3,
                    "minItems": 3,
                    "type": "array"
                  },
                  "note": {
                    "maxLength": 60,
                    "type": "string"
                  }
                },
                "required": [
                  "chart",
                  "legend"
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
              "transition": {
                "enum": [
                  "cut",
                  "fade"
                ]
              },
              "type": {
                "const": "agents"
              }
            },
            "required": [
              "type",
              "data",
              "say"
            ],
            "title": "Agent simulation",
            "type": "object"
          },
          {
            "$comment": "",
            "$schema": "https://json-schema.org/draft/2020-12/schema",
            "additionalProperties": false,
            "description": "What single number sums it up?",
            "properties": {
              "data": {
                "additionalProperties": false,
                "properties": {
                  "label": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "result": {
                    "allOf": [
                      {
                        "pattern": "\\S"
                      },
                      {
                        "pattern": "\\{n\\}"
                      }
                    ],
                    "maxLength": 60,
                    "minLength": 1,
                    "type": "string"
                  },
                  "values": {
                    "items": {
                      "type": "number"
                    },
                    "maxItems": 8,
                    "minItems": 2,
                    "type": "array"
                  }
                },
                "required": [
                  "label",
                  "result",
                  "values"
                ],
                "type": "object"
              },
              "say": {
                "items": {
                  "maxLength": 280,
                  "pattern": "\\S",
                  "type": "string"
                },
                "maxItems": 5,
                "minItems": 5,
                "type": "array"
              },
              "transition": {
                "enum": [
                  "cut",
                  "fade"
                ]
              },
              "type": {
                "const": "aggregate"
              }
            },
            "required": [
              "type",
              "data",
              "say"
            ],
            "title": "Aggregate",
            "type": "object"
          },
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
                          "pairs": {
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
                          "pairs": {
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
                          "pairs": {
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
                          "pairs": {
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
                          "pairs": {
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
            "description": "What is it like?",
            "properties": {
              "data": {
                "additionalProperties": false,
                "properties": {
                  "left": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "pairs": {
                    "items": {
                      "additionalProperties": false,
                      "properties": {
                        "concept": {
                          "maxLength": 60,
                          "minLength": 1,
                          "pattern": "\\S",
                          "type": "string"
                        },
                        "everyday": {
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
                        "concept",
                        "everyday"
                      ],
                      "type": "object"
                    },
                    "maxItems": 6,
                    "minItems": 2,
                    "type": "array"
                  },
                  "right": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  }
                },
                "required": [
                  "left",
                  "right",
                  "pairs"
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
                "const": "analogy"
              }
            },
            "required": [
              "type",
              "data",
              "say"
            ],
            "title": "Analogy",
            "type": "object"
          },
          {
            "$comment": "",
            "$schema": "https://json-schema.org/draft/2020-12/schema",
            "additionalProperties": false,
            "description": "What is it made of, part by part?",
            "properties": {
              "data": {
                "additionalProperties": false,
                "properties": {
                  "block": {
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
                  "body": {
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
                  "chips": {
                    "items": {
                      "maxLength": 60,
                      "minLength": 1,
                      "pattern": "\\S",
                      "type": "string"
                    },
                    "maxItems": 2,
                    "minItems": 2,
                    "type": "array"
                  },
                  "parts": {
                    "items": {
                      "maxLength": 60,
                      "minLength": 1,
                      "pattern": "\\S",
                      "type": "string"
                    },
                    "maxItems": 4,
                    "minItems": 4,
                    "type": "array"
                  }
                },
                "required": [
                  "parts",
                  "chips",
                  "block",
                  "body"
                ],
                "type": "object"
              },
              "say": {
                "items": {
                  "maxLength": 280,
                  "pattern": "\\S",
                  "type": "string"
                },
                "maxItems": 6,
                "minItems": 6,
                "type": "array"
              },
              "transition": {
                "enum": [
                  "cut",
                  "fade"
                ]
              },
              "type": {
                "const": "anatomy"
              }
            },
            "required": [
              "type",
              "data",
              "say"
            ],
            "title": "Anatomy",
            "type": "object"
          },
          {
            "$comment": "",
            "$schema": "https://json-schema.org/draft/2020-12/schema",
            "additionalProperties": false,
            "description": "What changed?",
            "properties": {
              "data": {
                "additionalProperties": false,
                "properties": {
                  "after": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "before": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "subject": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  }
                },
                "required": [
                  "before",
                  "after",
                  "subject"
                ],
                "type": "object"
              },
              "say": {
                "items": {
                  "maxLength": 280,
                  "pattern": "\\S",
                  "type": "string"
                },
                "maxItems": 3,
                "minItems": 3,
                "type": "array"
              },
              "transition": {
                "enum": [
                  "cut",
                  "fade"
                ]
              },
              "type": {
                "const": "before-after"
              }
            },
            "required": [
              "type",
              "data",
              "say"
            ],
            "title": "Before and after",
            "type": "object"
          },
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
                          "factors": {
                            "maxItems": 2,
                            "minItems": 2
                          },
                          "operators": {
                            "maxItems": 1,
                            "minItems": 1
                          }
                        }
                      }
                    }
                  },
                  {
                    "properties": {
                      "data": {
                        "properties": {
                          "factors": {
                            "maxItems": 3,
                            "minItems": 3
                          },
                          "operators": {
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
                          "factors": {
                            "maxItems": 4,
                            "minItems": 4
                          },
                          "operators": {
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
                          "factors": {
                            "maxItems": 5,
                            "minItems": 5
                          },
                          "operators": {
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
                          "factors": {
                            "maxItems": 6,
                            "minItems": 6
                          },
                          "operators": {
                            "maxItems": 5,
                            "minItems": 5
                          }
                        }
                      }
                    }
                  }
                ]
              }
            ],
            "description": "How much is it?",
            "properties": {
              "data": {
                "additionalProperties": false,
                "properties": {
                  "factors": {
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
                  "operators": {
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
                  "question": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "unit": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "value": {
                    "type": "number"
                  }
                },
                "required": [
                  "question",
                  "value",
                  "unit",
                  "factors",
                  "operators"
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
              "transition": {
                "enum": [
                  "cut",
                  "fade"
                ]
              },
              "type": {
                "const": "big-number"
              }
            },
            "required": [
              "type",
              "data",
              "say"
            ],
            "title": "Key figure",
            "type": "object"
          },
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
                          "frames": {
                            "maxItems": 2,
                            "minItems": 2
                          },
                          "returns": {
                            "maxItems": 1,
                            "minItems": 1
                          }
                        }
                      }
                    }
                  },
                  {
                    "properties": {
                      "data": {
                        "properties": {
                          "frames": {
                            "maxItems": 3,
                            "minItems": 3
                          },
                          "returns": {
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
                          "frames": {
                            "maxItems": 4,
                            "minItems": 4
                          },
                          "returns": {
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
                          "frames": {
                            "maxItems": 5,
                            "minItems": 5
                          },
                          "returns": {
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
                          "frames": {
                            "maxItems": 6,
                            "minItems": 6
                          },
                          "returns": {
                            "maxItems": 5,
                            "minItems": 5
                          }
                        }
                      }
                    }
                  }
                ]
              }
            ],
            "description": "Who calls whom, and how does it unwind?",
            "properties": {
              "data": {
                "additionalProperties": false,
                "properties": {
                  "code": {
                    "items": {
                      "maxLength": 60,
                      "pattern": "\\S",
                      "type": "string"
                    },
                    "maxItems": 6,
                    "minItems": 2,
                    "type": "array"
                  },
                  "frames": {
                    "items": {
                      "maxLength": 60,
                      "pattern": "\\S",
                      "type": "string"
                    },
                    "maxItems": 6,
                    "minItems": 2,
                    "type": "array"
                  },
                  "result": {
                    "maxLength": 60,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "returns": {
                    "items": {
                      "maxLength": 60,
                      "pattern": "\\S",
                      "type": "string"
                    },
                    "maxItems": 5,
                    "minItems": 1,
                    "type": "array"
                  },
                  "returnsLabel": {
                    "maxLength": 60,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "stackTitle": {
                    "maxLength": 60,
                    "pattern": "\\S",
                    "type": "string"
                  }
                },
                "required": [
                  "code",
                  "frames",
                  "stackTitle",
                  "returns",
                  "result"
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
              "transition": {
                "enum": [
                  "cut",
                  "fade"
                ]
              },
              "type": {
                "const": "call-stack"
              }
            },
            "required": [
              "type",
              "data",
              "say"
            ],
            "title": "Call stack",
            "type": "object"
          },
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
                          "causes": {
                            "maxItems": 2,
                            "minItems": 2
                          },
                          "links": {
                            "maxItems": 1,
                            "minItems": 1
                          }
                        }
                      }
                    }
                  },
                  {
                    "properties": {
                      "data": {
                        "properties": {
                          "causes": {
                            "maxItems": 3,
                            "minItems": 3
                          },
                          "links": {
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
                          "causes": {
                            "maxItems": 4,
                            "minItems": 4
                          },
                          "links": {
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
                          "causes": {
                            "maxItems": 5,
                            "minItems": 5
                          },
                          "links": {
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
                          "causes": {
                            "maxItems": 6,
                            "minItems": 6
                          },
                          "links": {
                            "maxItems": 5,
                            "minItems": 5
                          }
                        }
                      }
                    }
                  }
                ]
              }
            ],
            "description": "Why does it happen?",
            "properties": {
              "data": {
                "additionalProperties": false,
                "properties": {
                  "causes": {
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
                  "feedback": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "links": {
                    "items": {
                      "enum": [
                        "+",
                        "−"
                      ],
                      "type": "string"
                    },
                    "maxItems": 5,
                    "minItems": 1,
                    "type": "array"
                  },
                  "loop": {
                    "enum": [
                      "R",
                      "B"
                    ],
                    "type": "string"
                  },
                  "loopLabel": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  }
                },
                "required": [
                  "causes",
                  "links",
                  "feedback",
                  "loop",
                  "loopLabel"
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
              "transition": {
                "enum": [
                  "cut",
                  "fade"
                ]
              },
              "type": {
                "const": "causal-chain"
              }
            },
            "required": [
              "type",
              "data",
              "say"
            ],
            "title": "Cause and effect",
            "type": "object"
          },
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
              "transition": {
                "enum": [
                  "cut",
                  "fade"
                ]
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
          },
          {
            "$comment": "",
            "$schema": "https://json-schema.org/draft/2020-12/schema",
            "additionalProperties": false,
            "description": "What changed in the code, and why?",
            "properties": {
              "data": {
                "additionalProperties": false,
                "properties": {
                  "added": {
                    "items": {
                      "maxLength": 60,
                      "pattern": "\\S",
                      "type": "string"
                    },
                    "maxItems": 6,
                    "minItems": 2,
                    "type": "array"
                  },
                  "after": {
                    "maxLength": 60,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "before": {
                    "maxLength": 60,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "tokens": {
                    "items": {
                      "maxLength": 60,
                      "pattern": "\\S",
                      "type": "string"
                    },
                    "maxItems": 6,
                    "minItems": 2,
                    "type": "array"
                  }
                },
                "required": [
                  "before",
                  "after",
                  "tokens",
                  "added"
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
              "transition": {
                "enum": [
                  "cut",
                  "fade"
                ]
              },
              "type": {
                "const": "code-morph"
              }
            },
            "required": [
              "type",
              "data",
              "say"
            ],
            "title": "Code and formula",
            "type": "object"
          },
          {
            "$comment": "",
            "$schema": "https://json-schema.org/draft/2020-12/schema",
            "additionalProperties": false,
            "description": "What is inside, under the surface?",
            "properties": {
              "data": {
                "additionalProperties": false,
                "properties": {
                  "face": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "inner": {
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
                  "outside": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "side": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  }
                },
                "required": [
                  "outside",
                  "face",
                  "inner",
                  "side"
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
              "transition": {
                "enum": [
                  "cut",
                  "fade"
                ]
              },
              "type": {
                "const": "cutaway"
              }
            },
            "required": [
              "type",
              "data",
              "say"
            ],
            "title": "Cutaway",
            "type": "object"
          },
          {
            "$comment": "",
            "$schema": "https://json-schema.org/draft/2020-12/schema",
            "additionalProperties": false,
            "description": "What keeps repeating, and what improves each lap?",
            "properties": {
              "data": {
                "additionalProperties": false,
                "properties": {
                  "lap": {
                    "allOf": [
                      {
                        "pattern": "\\S"
                      },
                      {
                        "pattern": "\\{n\\}"
                      }
                    ],
                    "maxLength": 60,
                    "minLength": 1,
                    "type": "string"
                  },
                  "metric": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "note": {
                    "maxLength": 60,
                    "type": "string"
                  },
                  "stages": {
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
                  "value": {
                    "maximum": 100,
                    "minimum": 0,
                    "type": "number"
                  }
                },
                "required": [
                  "stages",
                  "metric",
                  "value",
                  "lap"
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
              "transition": {
                "enum": [
                  "cut",
                  "fade"
                ]
              },
              "type": {
                "const": "cycle"
              }
            },
            "required": [
              "type",
              "data",
              "say"
            ],
            "title": "Cycle",
            "type": "object"
          },
          {
            "$comment": "",
            "$schema": "https://json-schema.org/draft/2020-12/schema",
            "additionalProperties": false,
            "description": "How are the values spread?",
            "properties": {
              "data": {
                "additionalProperties": false,
                "properties": {
                  "axis": {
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
                  "binCount": {
                    "maximum": 8,
                    "minimum": 2,
                    "type": "integer"
                  },
                  "note": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "outlier": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "samples": {
                    "items": {
                      "maximum": 1,
                      "minimum": 0,
                      "type": "number"
                    },
                    "maxItems": 30,
                    "minItems": 2,
                    "type": "array"
                  }
                },
                "required": [
                  "axis",
                  "binCount",
                  "samples"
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
              "transition": {
                "enum": [
                  "cut",
                  "fade"
                ]
              },
              "type": {
                "const": "distribution"
              }
            },
            "required": [
              "type",
              "data",
              "say"
            ],
            "title": "Distribution",
            "type": "object"
          },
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
                          "messages": {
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
                          "messages": {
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
                          "messages": {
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
                          "messages": {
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
                          "messages": {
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
            "description": "Who sends what to whom, and in what order?",
            "properties": {
              "data": {
                "additionalProperties": false,
                "properties": {
                  "actors": {
                    "items": {
                      "additionalProperties": false,
                      "properties": {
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
                    "maxItems": 3,
                    "minItems": 2,
                    "type": "array"
                  },
                  "messages": {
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
                  "actors",
                  "messages"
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
                "const": "exchange"
              }
            },
            "required": [
              "type",
              "data",
              "say"
            ],
            "title": "Exchange",
            "type": "object"
          },
          {
            "$comment": "",
            "$schema": "https://json-schema.org/draft/2020-12/schema",
            "additionalProperties": false,
            "description": "Why does it get out of hand so fast?",
            "properties": {
              "data": {
                "additionalProperties": false,
                "properties": {
                  "compound": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "day": {
                    "allOf": [
                      {
                        "pattern": "\\S"
                      },
                      {
                        "pattern": "\\{n\\}"
                      }
                    ],
                    "maxLength": 60,
                    "minLength": 1,
                    "type": "string"
                  },
                  "linear": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  }
                },
                "required": [
                  "linear",
                  "compound",
                  "day"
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
              "transition": {
                "enum": [
                  "cut",
                  "fade"
                ]
              },
              "type": {
                "const": "exponential"
              }
            },
            "required": [
              "type",
              "data",
              "say"
            ],
            "title": "Exponential growth",
            "type": "object"
          },
          {
            "$comment": "",
            "$schema": "https://json-schema.org/draft/2020-12/schema",
            "additionalProperties": false,
            "description": "What happens in each case?",
            "properties": {
              "data": {
                "additionalProperties": false,
                "properties": {
                  "decision": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "fix": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "noLabel": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "start": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "yes": {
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
                  "yesLabel": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  }
                },
                "required": [
                  "start",
                  "decision",
                  "yes",
                  "fix",
                  "yesLabel",
                  "noLabel"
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
              "transition": {
                "enum": [
                  "cut",
                  "fade"
                ]
              },
              "type": {
                "const": "flow"
              }
            },
            "required": [
              "type",
              "data",
              "say"
            ],
            "title": "Flow with decisions",
            "type": "object"
          },
          {
            "$comment": "flow-allocation: data.links must specify the amounts sent from each source to each destination",
            "$schema": "https://json-schema.org/draft/2020-12/schema",
            "additionalProperties": false,
            "description": "Where does it come from and where does it go?",
            "properties": {
              "data": {
                "additionalProperties": false,
                "properties": {
                  "links": {
                    "items": {
                      "items": {
                        "maximum": 1000000000,
                        "minimum": 0,
                        "type": "integer"
                      },
                      "maxItems": 6,
                      "minItems": 2,
                      "type": "array"
                    },
                    "maxItems": 6,
                    "minItems": 2,
                    "type": "array"
                  },
                  "note": {
                    "maxLength": 60,
                    "type": "string"
                  },
                  "outcomes": {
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
                  "sources": {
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
                  "sources",
                  "outcomes"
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
              "transition": {
                "enum": [
                  "cut",
                  "fade"
                ]
              },
              "type": {
                "const": "flow-volume"
              }
            },
            "required": [
              "type",
              "data",
              "say"
            ],
            "title": "Flow of amounts",
            "type": "object"
          },
          {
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
              "transition": {
                "enum": [
                  "cut",
                  "fade"
                ]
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
          },
          {
            "$comment": "keyword-index: data.keyword select a word in the phrase",
            "$schema": "https://json-schema.org/draft/2020-12/schema",
            "additionalProperties": false,
            "description": "What is the one idea to remember?",
            "properties": {
              "data": {
                "additionalProperties": false,
                "properties": {
                  "keyword": {
                    "maximum": 59,
                    "minimum": 0,
                    "type": "integer"
                  },
                  "phrase": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "source": {
                    "maxLength": 60,
                    "type": "string"
                  }
                },
                "required": [
                  "phrase",
                  "keyword"
                ],
                "type": "object"
              },
              "say": {
                "items": {
                  "maxLength": 280,
                  "pattern": "\\S",
                  "type": "string"
                },
                "maxItems": 3,
                "minItems": 3,
                "type": "array"
              },
              "transition": {
                "enum": [
                  "cut",
                  "fade"
                ]
              },
              "type": {
                "const": "key-phrase"
              }
            },
            "required": [
              "type",
              "data",
              "say"
            ],
            "title": "Key phrase",
            "type": "object"
          },
          {
            "$comment": "",
            "$schema": "https://json-schema.org/draft/2020-12/schema",
            "additionalProperties": false,
            "description": "How does the case relate to the rule?",
            "properties": {
              "data": {
                "additionalProperties": false,
                "properties": {
                  "case": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "exception": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "rule": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "rungs": {
                    "items": {
                      "maxLength": 60,
                      "minLength": 1,
                      "pattern": "\\S",
                      "type": "string"
                    },
                    "maxItems": 3,
                    "minItems": 3,
                    "type": "array"
                  }
                },
                "required": [
                  "rungs",
                  "case",
                  "rule",
                  "exception"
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
              "transition": {
                "enum": [
                  "cut",
                  "fade"
                ]
              },
              "type": {
                "const": "ladder"
              }
            },
            "required": [
              "type",
              "data",
              "say"
            ],
            "title": "Ladder of abstraction",
            "type": "object"
          },
          {
            "$comment": "",
            "$schema": "https://json-schema.org/draft/2020-12/schema",
            "additionalProperties": false,
            "description": "Where is the detail inside the whole?",
            "properties": {
              "data": {
                "additionalProperties": false,
                "properties": {
                  "finding": {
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
                  "finding"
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
              "transition": {
                "enum": [
                  "cut",
                  "fade"
                ]
              },
              "type": {
                "const": "lens"
              }
            },
            "required": [
              "type",
              "data",
              "say"
            ],
            "title": "Lens",
            "type": "object"
          },
          {
            "$comment": "",
            "$schema": "https://json-schema.org/draft/2020-12/schema",
            "additionalProperties": false,
            "description": "Who is speaking?",
            "properties": {
              "data": {
                "additionalProperties": false,
                "properties": {
                  "name": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "note": {
                    "maxLength": 60,
                    "type": "string"
                  },
                  "role": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  }
                },
                "required": [
                  "name",
                  "role"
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
              "transition": {
                "enum": [
                  "cut",
                  "fade"
                ]
              },
              "type": {
                "const": "lower-third"
              }
            },
            "required": [
              "type",
              "data",
              "say"
            ],
            "title": "Lower third",
            "type": "object"
          },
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
              "transition": {
                "enum": [
                  "cut",
                  "fade"
                ]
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
          },
          {
            "$comment": "",
            "$schema": "https://json-schema.org/draft/2020-12/schema",
            "additionalProperties": false,
            "description": "Is it true?",
            "properties": {
              "data": {
                "additionalProperties": false,
                "properties": {
                  "fact": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "factText": {
                    "items": {
                      "maxLength": 60,
                      "minLength": 1,
                      "pattern": "\\S",
                      "type": "string"
                    },
                    "maxItems": 2,
                    "minItems": 2,
                    "type": "array"
                  },
                  "myth": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "mythText": {
                    "items": {
                      "maxLength": 60,
                      "minLength": 1,
                      "pattern": "\\S",
                      "type": "string"
                    },
                    "maxItems": 2,
                    "minItems": 2,
                    "type": "array"
                  }
                },
                "required": [
                  "myth",
                  "mythText",
                  "fact",
                  "factText"
                ],
                "type": "object"
              },
              "say": {
                "items": {
                  "maxLength": 280,
                  "pattern": "\\S",
                  "type": "string"
                },
                "maxItems": 3,
                "minItems": 3,
                "type": "array"
              },
              "transition": {
                "enum": [
                  "cut",
                  "fade"
                ]
              },
              "type": {
                "const": "myth-fact"
              }
            },
            "required": [
              "type",
              "data",
              "say"
            ],
            "title": "Myth and fact",
            "type": "object"
          },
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
                          "nodes": {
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
                          "nodes": {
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
                          "nodes": {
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
                          "nodes": {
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
                          "nodes": {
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
            "description": "How is it connected, and what happens if one part fails?",
            "properties": {
              "data": {
                "additionalProperties": false,
                "properties": {
                  "nodes": {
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
                  "nodes"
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
                "const": "network"
              }
            },
            "required": [
              "type",
              "data",
              "say"
            ],
            "title": "Network",
            "type": "object"
          },
          {
            "$comment": "share-total: data.parts must sum to 100%",
            "$schema": "https://json-schema.org/draft/2020-12/schema",
            "additionalProperties": false,
            "allOf": [
              {
                "oneOf": [
                  {
                    "properties": {
                      "data": {
                        "properties": {
                          "parts": {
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
                          "parts": {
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
                          "parts": {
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
                          "parts": {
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
                  }
                ]
              },
              {
                "properties": {
                  "data": {
                    "properties": {
                      "parts": {
                        "items": {
                          "properties": {
                            "share": {
                              "pattern": "^(?=[0-9.]*[1-9])[0-9]+(?:\\.[0-9]+)?%$"
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
            ],
            "description": "What is it made of, and how much of each?",
            "properties": {
              "data": {
                "additionalProperties": false,
                "properties": {
                  "check": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "note": {
                    "maxLength": 60,
                    "type": "string"
                  },
                  "parts": {
                    "items": {
                      "additionalProperties": false,
                      "properties": {
                        "label": {
                          "maxLength": 60,
                          "minLength": 1,
                          "pattern": "\\S",
                          "type": "string"
                        },
                        "share": {
                          "maxLength": 60,
                          "minLength": 1,
                          "pattern": "\\S",
                          "type": "string"
                        }
                      },
                      "required": [
                        "label",
                        "share"
                      ],
                      "type": "object"
                    },
                    "maxItems": 5,
                    "minItems": 2,
                    "type": "array"
                  },
                  "total": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  }
                },
                "required": [
                  "parts",
                  "total",
                  "check"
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
                "const": "part-whole"
              }
            },
            "required": [
              "type",
              "data",
              "say"
            ],
            "title": "Part and whole",
            "type": "object"
          },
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
          },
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
                          },
                          "placements": {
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
                          "items": {
                            "maxItems": 3,
                            "minItems": 3
                          },
                          "placements": {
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
                          "items": {
                            "maxItems": 4,
                            "minItems": 4
                          },
                          "placements": {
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
                          "items": {
                            "maxItems": 5,
                            "minItems": 5
                          },
                          "placements": {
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
                          "items": {
                            "maxItems": 6,
                            "minItems": 6
                          },
                          "placements": {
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
            "description": "Where does each option fall on two criteria?",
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
                  "placements": {
                    "items": {
                      "enum": [
                        0,
                        1,
                        2,
                        3
                      ],
                      "type": "integer"
                    },
                    "maxItems": 6,
                    "minItems": 2,
                    "type": "array"
                  },
                  "quadrants": {
                    "items": {
                      "maxLength": 60,
                      "minLength": 1,
                      "pattern": "\\S",
                      "type": "string"
                    },
                    "maxItems": 4,
                    "minItems": 4,
                    "type": "array"
                  },
                  "x": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "y": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  }
                },
                "required": [
                  "x",
                  "y",
                  "quadrants",
                  "items",
                  "placements"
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
              "transition": {
                "enum": [
                  "cut",
                  "fade"
                ]
              },
              "type": {
                "const": "quadrant"
              }
            },
            "required": [
              "type",
              "data",
              "say"
            ],
            "title": "2×2 matrix",
            "type": "object"
          },
          {
            "$comment": "",
            "$schema": "https://json-schema.org/draft/2020-12/schema",
            "additionalProperties": false,
            "description": "What is the answer to this question?",
            "properties": {
              "data": {
                "additionalProperties": false,
                "properties": {
                  "answer": {
                    "items": {
                      "maxLength": 60,
                      "minLength": 1,
                      "pattern": "\\S",
                      "type": "string"
                    },
                    "maxItems": 2,
                    "minItems": 2,
                    "type": "array"
                  },
                  "pause": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "question": {
                    "items": {
                      "maxLength": 60,
                      "minLength": 1,
                      "pattern": "\\S",
                      "type": "string"
                    },
                    "maxItems": 2,
                    "minItems": 2,
                    "type": "array"
                  }
                },
                "required": [
                  "question",
                  "answer",
                  "pause"
                ],
                "type": "object"
              },
              "say": {
                "items": {
                  "maxLength": 280,
                  "pattern": "\\S",
                  "type": "string"
                },
                "maxItems": 3,
                "minItems": 3,
                "type": "array"
              },
              "transition": {
                "enum": [
                  "cut",
                  "fade"
                ]
              },
              "type": {
                "const": "question-answer"
              }
            },
            "required": [
              "type",
              "data",
              "say"
            ],
            "title": "Question and answer",
            "type": "object"
          },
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
              },
              {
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
                  "rows",
                  "values"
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
              "transition": {
                "enum": [
                  "cut",
                  "fade"
                ]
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
          },
          {
            "$comment": "",
            "$schema": "https://json-schema.org/draft/2020-12/schema",
            "additionalProperties": false,
            "description": "Does one thing go with the other?",
            "properties": {
              "data": {
                "additionalProperties": false,
                "properties": {
                  "note": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "outlier": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "outlierPoint": {
                    "additionalProperties": false,
                    "properties": {
                      "x": {
                        "maximum": 1,
                        "minimum": 0,
                        "type": "number"
                      },
                      "y": {
                        "maximum": 1,
                        "minimum": 0,
                        "type": "number"
                      }
                    },
                    "required": [
                      "x",
                      "y"
                    ],
                    "type": "object"
                  },
                  "points": {
                    "items": {
                      "additionalProperties": false,
                      "properties": {
                        "x": {
                          "maximum": 1,
                          "minimum": 0,
                          "type": "number"
                        },
                        "y": {
                          "maximum": 1,
                          "minimum": 0,
                          "type": "number"
                        }
                      },
                      "required": [
                        "x",
                        "y"
                      ],
                      "type": "object"
                    },
                    "maxItems": 10,
                    "minItems": 2,
                    "type": "array"
                  },
                  "shift": {
                    "maximum": 1,
                    "minimum": -1,
                    "type": "number"
                  },
                  "x": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "y": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  }
                },
                "required": [
                  "x",
                  "y",
                  "points",
                  "outlierPoint",
                  "shift"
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
              "transition": {
                "enum": [
                  "cut",
                  "fade"
                ]
              },
              "type": {
                "const": "relationship"
              }
            },
            "required": [
              "type",
              "data",
              "say"
            ],
            "title": "Relationship",
            "type": "object"
          },
          {
            "$comment": "",
            "$schema": "https://json-schema.org/draft/2020-12/schema",
            "additionalProperties": false,
            "description": "How does chance become a shape?",
            "properties": {
              "data": {
                "additionalProperties": false,
                "properties": {},
                "required": [],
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
              "transition": {
                "enum": [
                  "cut",
                  "fade"
                ]
              },
              "type": {
                "const": "sampling"
              }
            },
            "required": [
              "type",
              "data",
              "say"
            ],
            "title": "Chance and sampling",
            "type": "object"
          },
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
              "transition": {
                "enum": [
                  "cut",
                  "fade"
                ]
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
          },
          {
            "$comment": "endpoint-unit: data.rows must use the same unit across all endpoints",
            "$schema": "https://json-schema.org/draft/2020-12/schema",
            "additionalProperties": false,
            "description": "What went up and what went down?",
            "properties": {
              "data": {
                "additionalProperties": false,
                "properties": {
                  "left": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "note": {
                    "maxLength": 60,
                    "type": "string"
                  },
                  "right": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "rows": {
                    "items": {
                      "additionalProperties": false,
                      "properties": {
                        "left": {
                          "allOf": [
                            {
                              "pattern": "\\S"
                            },
                            {
                              "pattern": "^\\S(?:[^\\r\\n]{0,58}\\S)? {2,}(?<amount>(?<value>[+−-]?(?:[0-9]{1,7}(?:\\.[0-9]{1,8})?|\\.[0-9]{1,8}))(?: ?(?<unit>[^\\s.0-9][^\\s0-9]*))?)$"
                            }
                          ],
                          "maxLength": 60,
                          "minLength": 1,
                          "type": "string"
                        },
                        "right": {
                          "allOf": [
                            {
                              "pattern": "\\S"
                            },
                            {
                              "pattern": "^(?<amount>(?<value>[+−-]?(?:[0-9]{1,7}(?:\\.[0-9]{1,8})?|\\.[0-9]{1,8}))(?: ?(?<unit>[^\\s.0-9][^\\s0-9]*))?) {2,}\\S(?:[^\\r\\n]{0,58}\\S)?$"
                            }
                          ],
                          "maxLength": 60,
                          "minLength": 1,
                          "type": "string"
                        }
                      },
                      "required": [
                        "left",
                        "right"
                      ],
                      "type": "object"
                    },
                    "maxItems": 6,
                    "minItems": 2,
                    "type": "array"
                  }
                },
                "required": [
                  "left",
                  "right",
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
              "transition": {
                "enum": [
                  "cut",
                  "fade"
                ]
              },
              "type": {
                "const": "slope"
              }
            },
            "required": [
              "type",
              "data",
              "say"
            ],
            "title": "Slope chart",
            "type": "object"
          },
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
                          "values": {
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
                          "values": {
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
                          "values": {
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
                          "values": {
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
                          "values": {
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
                  },
                  {
                    "properties": {
                      "data": {
                        "properties": {
                          "values": {
                            "maxItems": 7,
                            "minItems": 7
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
              }
            ],
            "description": "How does the algorithm get there?",
            "properties": {
              "data": {
                "additionalProperties": false,
                "properties": {
                  "values": {
                    "items": {
                      "maxLength": 60,
                      "pattern": "^[+-]?(?:[0-9]+(?:\\.[0-9]+)?|\\.[0-9]+)$",
                      "type": "string"
                    },
                    "maxItems": 7,
                    "minItems": 2,
                    "type": "array"
                  }
                },
                "required": [
                  "values"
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
                "const": "sorting"
              }
            },
            "required": [
              "type",
              "data",
              "say"
            ],
            "title": "Algorithm step by step",
            "type": "object"
          },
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
                          "layers": {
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
                          "layers": {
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
                          "layers": {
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
                          "layers": {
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
                          "layers": {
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
            "description": "How is it organized, from top to bottom?",
            "properties": {
              "data": {
                "additionalProperties": false,
                "properties": {
                  "layers": {
                    "items": {
                      "additionalProperties": false,
                      "properties": {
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
                  "layers"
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
                "const": "stack"
              }
            },
            "required": [
              "type",
              "data",
              "say"
            ],
            "title": "Stack of layers",
            "type": "object"
          },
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
              "transition": {
                "enum": [
                  "cut",
                  "fade"
                ]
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
          },
          {
            "$comment": "stock-balance: data.outflowAfter must exceed the inflow, with the initial outflow below the inflow",
            "$schema": "https://json-schema.org/draft/2020-12/schema",
            "additionalProperties": false,
            "description": "Why does it pile up or drain?",
            "properties": {
              "data": {
                "additionalProperties": false,
                "properties": {
                  "inflow": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "level": {
                    "allOf": [
                      {
                        "pattern": "\\S"
                      },
                      {
                        "pattern": "\\{n\\}"
                      }
                    ],
                    "maxLength": 60,
                    "minLength": 1,
                    "type": "string"
                  },
                  "outflow": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "outflowAfter": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  }
                },
                "required": [
                  "inflow",
                  "outflow",
                  "outflowAfter",
                  "level"
                ],
                "type": "object"
              },
              "say": {
                "items": {
                  "maxLength": 280,
                  "pattern": "\\S",
                  "type": "string"
                },
                "maxItems": 3,
                "minItems": 3,
                "type": "array"
              },
              "transition": {
                "enum": [
                  "cut",
                  "fade"
                ]
              },
              "type": {
                "const": "stock-flow"
              }
            },
            "required": [
              "type",
              "data",
              "say"
            ],
            "title": "Stock and flow",
            "type": "object"
          },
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
                          "examples": {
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
                          "examples": {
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
                          "examples": {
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
                          "examples": {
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
                          "examples": {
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
                "oneOf": [
                  {
                    "properties": {
                      "data": {
                        "properties": {
                          "examples": {
                            "maxItems": 2,
                            "minItems": 2
                          },
                          "points": {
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
                          "examples": {
                            "maxItems": 3,
                            "minItems": 3
                          },
                          "points": {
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
                          "examples": {
                            "maxItems": 4,
                            "minItems": 4
                          },
                          "points": {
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
                          "examples": {
                            "maxItems": 5,
                            "minItems": 5
                          },
                          "points": {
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
                          "examples": {
                            "maxItems": 6,
                            "minItems": 6
                          },
                          "points": {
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
            "description": "What does this word mean?",
            "properties": {
              "data": {
                "additionalProperties": false,
                "properties": {
                  "definition": {
                    "items": {
                      "maxLength": 60,
                      "minLength": 1,
                      "pattern": "\\S",
                      "type": "string"
                    },
                    "maxItems": 2,
                    "minItems": 2,
                    "type": "array"
                  },
                  "examples": {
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
                  "near": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "note": {
                    "maxLength": 60,
                    "type": "string"
                  },
                  "points": {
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
                  "term": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  }
                },
                "required": [
                  "term",
                  "definition",
                  "examples",
                  "points",
                  "near"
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
                "const": "term"
              }
            },
            "required": [
              "type",
              "data",
              "say"
            ],
            "title": "Term",
            "type": "object"
          },
          {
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
              "transition": {
                "enum": [
                  "cut",
                  "fade"
                ]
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
          },
          {
            "$comment": "",
            "$schema": "https://json-schema.org/draft/2020-12/schema",
            "additionalProperties": false,
            "description": "Where are we in the video?",
            "properties": {
              "data": {
                "additionalProperties": false,
                "properties": {
                  "kicker": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "number": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "title": {
                    "items": {
                      "maxLength": 60,
                      "minLength": 1,
                      "pattern": "\\S",
                      "type": "string"
                    },
                    "maxItems": 2,
                    "minItems": 2,
                    "type": "array"
                  }
                },
                "required": [
                  "number",
                  "kicker",
                  "title"
                ],
                "type": "object"
              },
              "say": {
                "items": {
                  "maxLength": 280,
                  "pattern": "\\S",
                  "type": "string"
                },
                "maxItems": 3,
                "minItems": 3,
                "type": "array"
              },
              "transition": {
                "enum": [
                  "cut",
                  "fade"
                ]
              },
              "type": {
                "const": "title-card"
              }
            },
            "required": [
              "type",
              "data",
              "say"
            ],
            "title": "Chapter card",
            "type": "object"
          },
          {
            "$comment": "candidate-pick: data.picked must occur in the first candidate list\nduplicate-token: data.first must be unique in the candidate list\nprobability-total: data.first must total at most 100%\ncandidate-pick: data.picked must occur in the second candidate list\nduplicate-token: data.second must be unique in the candidate list\nprobability-total: data.second must total at most 100%",
            "$schema": "https://json-schema.org/draft/2020-12/schema",
            "additionalProperties": false,
            "description": "How does a model write?\n\nRun Kimen scene validation after JSON Schema validation for these additional rules:\ncandidate-pick: data.picked must occur in the first candidate list\nduplicate-token: data.first must be unique in the candidate list\nprobability-total: data.first must total at most 100%\ncandidate-pick: data.picked must occur in the second candidate list\nduplicate-token: data.second must be unique in the candidate list\nprobability-total: data.second must total at most 100%",
            "properties": {
              "data": {
                "additionalProperties": false,
                "properties": {
                  "first": {
                    "items": {
                      "additionalProperties": false,
                      "properties": {
                        "p": {
                          "allOf": [
                            {
                              "pattern": "\\S"
                            },
                            {
                              "pattern": "^(?:100(?:\\.0+)?|[0-9]{1,2}(?:\\.[0-9]+)?)%$"
                            }
                          ],
                          "maxLength": 60,
                          "type": "string"
                        },
                        "token": {
                          "maxLength": 60,
                          "minLength": 1,
                          "type": "string"
                        }
                      },
                      "required": [
                        "token",
                        "p"
                      ],
                      "type": "object"
                    },
                    "maxItems": 6,
                    "minItems": 2,
                    "type": "array"
                  },
                  "note": {
                    "maxLength": 60,
                    "type": "string"
                  },
                  "picked": {
                    "items": {
                      "maxLength": 60,
                      "minLength": 1,
                      "type": "string"
                    },
                    "maxItems": 2,
                    "minItems": 2,
                    "type": "array"
                  },
                  "prompt": {
                    "maxLength": 60,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "second": {
                    "items": {
                      "additionalProperties": false,
                      "properties": {
                        "p": {
                          "allOf": [
                            {
                              "pattern": "\\S"
                            },
                            {
                              "pattern": "^(?:100(?:\\.0+)?|[0-9]{1,2}(?:\\.[0-9]+)?)%$"
                            }
                          ],
                          "maxLength": 60,
                          "type": "string"
                        },
                        "token": {
                          "maxLength": 60,
                          "minLength": 1,
                          "type": "string"
                        }
                      },
                      "required": [
                        "token",
                        "p"
                      ],
                      "type": "object"
                    },
                    "maxItems": 6,
                    "minItems": 2,
                    "type": "array"
                  },
                  "title": {
                    "maxLength": 60,
                    "pattern": "\\S",
                    "type": "string"
                  }
                },
                "required": [
                  "prompt",
                  "picked",
                  "first",
                  "second",
                  "title"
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
              "transition": {
                "enum": [
                  "cut",
                  "fade"
                ]
              },
              "type": {
                "const": "token-stream"
              }
            },
            "required": [
              "type",
              "data",
              "say"
            ],
            "title": "Token by token",
            "type": "object"
          },
          {
            "$comment": "code-line: data.snapshots must index a supplied code line\nvariable-count: data.snapshots needs one value per variable",
            "$schema": "https://json-schema.org/draft/2020-12/schema",
            "additionalProperties": false,
            "allOf": [
              {
                "if": {
                  "properties": {
                    "data": {
                      "allOf": [
                        {
                          "required": [
                            "snapshots"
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
                            "code": {
                              "maxItems": 2,
                              "minItems": 2
                            },
                            "snapshots": {
                              "items": {
                                "properties": {
                                  "line": {
                                    "maximum": 1,
                                    "minimum": 0
                                  }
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
                            "code": {
                              "maxItems": 3,
                              "minItems": 3
                            },
                            "snapshots": {
                              "items": {
                                "properties": {
                                  "line": {
                                    "maximum": 2,
                                    "minimum": 0
                                  }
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
                            "code": {
                              "maxItems": 4,
                              "minItems": 4
                            },
                            "snapshots": {
                              "items": {
                                "properties": {
                                  "line": {
                                    "maximum": 3,
                                    "minimum": 0
                                  }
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
                            "code": {
                              "maxItems": 5,
                              "minItems": 5
                            },
                            "snapshots": {
                              "items": {
                                "properties": {
                                  "line": {
                                    "maximum": 4,
                                    "minimum": 0
                                  }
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
                            "code": {
                              "maxItems": 6,
                              "minItems": 6
                            },
                            "snapshots": {
                              "items": {
                                "properties": {
                                  "line": {
                                    "maximum": 5,
                                    "minimum": 0
                                  }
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
                          "required": [
                            "snapshots"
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
                            "snapshots": {
                              "items": {
                                "properties": {
                                  "values": {
                                    "maxItems": 2,
                                    "minItems": 2
                                  }
                                }
                              }
                            },
                            "vars": {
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
                            "snapshots": {
                              "items": {
                                "properties": {
                                  "values": {
                                    "maxItems": 3,
                                    "minItems": 3
                                  }
                                }
                              }
                            },
                            "vars": {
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
                            "snapshots": {
                              "items": {
                                "properties": {
                                  "values": {
                                    "maxItems": 4,
                                    "minItems": 4
                                  }
                                }
                              }
                            },
                            "vars": {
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
                            "snapshots": {
                              "items": {
                                "properties": {
                                  "values": {
                                    "maxItems": 5,
                                    "minItems": 5
                                  }
                                }
                              }
                            },
                            "vars": {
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
                            "snapshots": {
                              "items": {
                                "properties": {
                                  "values": {
                                    "maxItems": 6,
                                    "minItems": 6
                                  }
                                }
                              }
                            },
                            "vars": {
                              "maxItems": 6,
                              "minItems": 6
                            }
                          }
                        }
                      }
                    }
                  ]
                }
              }
            ],
            "description": "What does the code do, line by line?",
            "properties": {
              "data": {
                "additionalProperties": false,
                "properties": {
                  "code": {
                    "items": {
                      "maxLength": 60,
                      "pattern": "\\S",
                      "type": "string"
                    },
                    "maxItems": 6,
                    "minItems": 2,
                    "type": "array"
                  },
                  "outTitle": {
                    "maxLength": 60,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "output": {
                    "maxLength": 60,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "snapshots": {
                    "items": {
                      "additionalProperties": false,
                      "properties": {
                        "line": {
                          "minimum": 0,
                          "type": "integer"
                        },
                        "values": {
                          "items": {
                            "maxLength": 60,
                            "type": "string"
                          },
                          "maxItems": 6,
                          "minItems": 2,
                          "type": "array"
                        }
                      },
                      "required": [
                        "line",
                        "values"
                      ],
                      "type": "object"
                    },
                    "maxItems": 4,
                    "minItems": 4,
                    "type": "array"
                  },
                  "vars": {
                    "items": {
                      "maxLength": 60,
                      "pattern": "\\S",
                      "type": "string"
                    },
                    "maxItems": 6,
                    "minItems": 2,
                    "type": "array"
                  },
                  "varsTitle": {
                    "maxLength": 60,
                    "pattern": "\\S",
                    "type": "string"
                  }
                },
                "required": [
                  "code",
                  "varsTitle",
                  "vars",
                  "outTitle",
                  "output"
                ],
                "type": "object"
              },
              "say": {
                "items": {
                  "maxLength": 280,
                  "pattern": "\\S",
                  "type": "string"
                },
                "maxItems": 5,
                "minItems": 5,
                "type": "array"
              },
              "transition": {
                "enum": [
                  "cut",
                  "fade"
                ]
              },
              "type": {
                "const": "trace"
              }
            },
            "required": [
              "type",
              "data",
              "say"
            ],
            "title": "Execution trace",
            "type": "object"
          },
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
                          "nodes": {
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
                          "nodes": {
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
                          "nodes": {
                            "maxItems": 4,
                            "minItems": 4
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
                          "nodes": {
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
                          "nodes": {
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
                  },
                  {
                    "properties": {
                      "data": {
                        "properties": {
                          "nodes": {
                            "maxItems": 7,
                            "minItems": 7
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
                          "nodes": {
                            "maxItems": 8,
                            "minItems": 8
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
                          "nodes": {
                            "maxItems": 9,
                            "minItems": 9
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
              }
            ],
            "description": "How does it branch?",
            "properties": {
              "data": {
                "additionalProperties": false,
                "properties": {
                  "nodes": {
                    "items": {
                      "maxLength": 60,
                      "minLength": 1,
                      "pattern": "\\S",
                      "type": "string"
                    },
                    "maxItems": 9,
                    "minItems": 2,
                    "type": "array"
                  }
                },
                "required": [
                  "nodes"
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
                "const": "tree"
              }
            },
            "required": [
              "type",
              "data",
              "say"
            ],
            "title": "Tree",
            "type": "object"
          },
          {
            "$comment": "",
            "$schema": "https://json-schema.org/draft/2020-12/schema",
            "additionalProperties": false,
            "description": "How does it evolve over time?",
            "properties": {
              "data": {
                "additionalProperties": false,
                "properties": {
                  "event": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "gap": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "note": {
                    "maxLength": 60,
                    "type": "string"
                  },
                  "x": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "y": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  }
                },
                "required": [
                  "x",
                  "y",
                  "event",
                  "gap"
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
              "transition": {
                "enum": [
                  "cut",
                  "fade"
                ]
              },
              "type": {
                "const": "trend"
              }
            },
            "required": [
              "type",
              "data",
              "say"
            ],
            "title": "Trend",
            "type": "object"
          },
          {
            "$comment": "",
            "$schema": "https://json-schema.org/draft/2020-12/schema",
            "additionalProperties": false,
            "description": "How do I do it in the interface?",
            "properties": {
              "data": {
                "additionalProperties": false,
                "properties": {
                  "done": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "menu": {
                    "items": {
                      "maxLength": 60,
                      "minLength": 1,
                      "pattern": "\\S",
                      "type": "string"
                    },
                    "maxItems": 3,
                    "minItems": 3,
                    "type": "array"
                  },
                  "screens": {
                    "items": {
                      "maxLength": 60,
                      "minLength": 1,
                      "pattern": "\\S",
                      "type": "string"
                    },
                    "maxItems": 2,
                    "minItems": 2,
                    "type": "array"
                  },
                  "setting": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  }
                },
                "required": [
                  "menu",
                  "screens",
                  "setting",
                  "done"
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
              "transition": {
                "enum": [
                  "cut",
                  "fade"
                ]
              },
              "type": {
                "const": "ui-walkthrough"
              }
            },
            "required": [
              "type",
              "data",
              "say"
            ],
            "title": "UI walkthrough",
            "type": "object"
          },
          {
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
              "transition": {
                "enum": [
                  "cut",
                  "fade"
                ]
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
          },
          {
            "$comment": "",
            "$schema": "https://json-schema.org/draft/2020-12/schema",
            "additionalProperties": false,
            "description": "What do they share?",
            "properties": {
              "data": {
                "additionalProperties": false,
                "properties": {
                  "a": {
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
                      "name": {
                        "maxLength": 60,
                        "minLength": 1,
                        "pattern": "\\S",
                        "type": "string"
                      }
                    },
                    "required": [
                      "name",
                      "items"
                    ],
                    "type": "object"
                  },
                  "b": {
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
                      "name": {
                        "maxLength": 60,
                        "minLength": 1,
                        "pattern": "\\S",
                        "type": "string"
                      }
                    },
                    "required": [
                      "name",
                      "items"
                    ],
                    "type": "object"
                  },
                  "name": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "shared": {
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
                  "a",
                  "b",
                  "shared",
                  "name"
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
              "transition": {
                "enum": [
                  "cut",
                  "fade"
                ]
              },
              "type": {
                "const": "venn"
              }
            },
            "required": [
              "type",
              "data",
              "say"
            ],
            "title": "Intersection",
            "type": "object"
          },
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
                          "rows": {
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
                          "rows": {
                            "maxItems": 3,
                            "minItems": 3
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
                          "rows": {
                            "maxItems": 4,
                            "minItems": 4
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
                          "rows": {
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
                          "rows": {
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
            "description": "How do these two differ?",
            "properties": {
              "data": {
                "additionalProperties": false,
                "properties": {
                  "left": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "right": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "rows": {
                    "items": {
                      "additionalProperties": false,
                      "properties": {
                        "criterion": {
                          "maxLength": 60,
                          "minLength": 1,
                          "pattern": "\\S",
                          "type": "string"
                        },
                        "left": {
                          "maxLength": 60,
                          "minLength": 1,
                          "pattern": "\\S",
                          "type": "string"
                        },
                        "right": {
                          "maxLength": 60,
                          "minLength": 1,
                          "pattern": "\\S",
                          "type": "string"
                        }
                      },
                      "required": [
                        "criterion",
                        "left",
                        "right"
                      ],
                      "type": "object"
                    },
                    "maxItems": 6,
                    "minItems": 2,
                    "type": "array"
                  }
                },
                "required": [
                  "left",
                  "right",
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
                "type": "array"
              },
              "transition": {
                "enum": [
                  "cut",
                  "fade"
                ]
              },
              "type": {
                "const": "versus"
              }
            },
            "required": [
              "type",
              "data",
              "say"
            ],
            "title": "Versus",
            "type": "object"
          },
          {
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
              "transition": {
                "enum": [
                  "cut",
                  "fade"
                ]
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
          },
          {
            "$comment": "percent-crossing: data.outputs must start at or below its limit when halved and finish above it",
            "$schema": "https://json-schema.org/draft/2020-12/schema",
            "additionalProperties": false,
            "description": "What would happen if...?",
            "properties": {
              "data": {
                "additionalProperties": false,
                "properties": {
                  "input": {
                    "maxLength": 60,
                    "minLength": 1,
                    "pattern": "\\S",
                    "type": "string"
                  },
                  "note": {
                    "maxLength": 60,
                    "type": "string"
                  },
                  "outputs": {
                    "items": {
                      "additionalProperties": false,
                      "properties": {
                        "label": {
                          "maxLength": 60,
                          "minLength": 1,
                          "pattern": "\\S",
                          "type": "string"
                        },
                        "limit": {
                          "maxLength": 60,
                          "minLength": 1,
                          "pattern": "\\S",
                          "type": "string"
                        },
                        "value": {
                          "maximum": 100,
                          "minimum": 0,
                          "type": "number"
                        }
                      },
                      "required": [
                        "label",
                        "limit",
                        "value"
                      ],
                      "type": "object"
                    },
                    "maxItems": 2,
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
                    "maxItems": 3,
                    "minItems": 3,
                    "type": "array"
                  }
                },
                "required": [
                  "input",
                  "ticks",
                  "outputs"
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
              "transition": {
                "enum": [
                  "cut",
                  "fade"
                ]
              },
              "type": {
                "const": "what-if"
              }
            },
            "required": [
              "type",
              "data",
              "say"
            ],
            "title": "What if",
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
