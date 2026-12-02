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
  "tag": "ki-scene-trace",
  "whenNotToUse": "For call structure (call-stack) or a diff (code-morph).",
  "whenToUse": "To follow the active line, recorded variable values and output of one execution."
};
export const descriptor: SceneDescriptor = {
  "avoid": "For call structure (call-stack) or a diff (code-morph).",
  "family": "code-and-ai",
  "fields": {
    "code": {
      "item": {
        "kind": "text",
        "max": 60,
        "nonblank": true,
        "required": true,
        "target": {
          "pattern": "lc{i}",
          "slot": "text"
        }
      },
      "kind": "list",
      "max": 6,
      "min": 2,
      "required": true
    },
    "outTitle": {
      "kind": "text",
      "max": 60,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "oh",
        "slot": "text"
      }
    },
    "output": {
      "kind": "text",
      "max": 60,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "out",
        "slot": "text"
      }
    },
    "snapshots": {
      "item": {
        "fields": {
          "line": {
            "kind": "integer",
            "min": 0,
            "required": true
          },
          "values": {
            "item": {
              "kind": "text",
              "max": 60
            },
            "kind": "list",
            "max": 6,
            "min": 2,
            "required": true
          }
        },
        "kind": "object"
      },
      "kind": "list",
      "max": 4,
      "min": 4
    },
    "vars": {
      "item": {
        "kind": "text",
        "max": 60,
        "nonblank": true,
        "required": true
      },
      "kind": "list",
      "max": 6,
      "min": 2,
      "required": true
    },
    "varsTitle": {
      "kind": "text",
      "max": 60,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "vh",
        "slot": "text"
      }
    }
  },
  "id": "trace",
  "name": "Execution trace",
  "parts": [
    {
      "pattern": "code"
    },
    {
      "pattern": "cur"
    },
    {
      "pattern": "vars"
    },
    {
      "pattern": "vh"
    },
    {
      "pattern": "outb"
    },
    {
      "pattern": "oh"
    },
    {
      "pattern": "out"
    },
    {
      "pattern": "vt"
    },
    {
      "pattern": "vp"
    },
    {
      "pattern": "v2"
    },
    {
      "pattern": "v3"
    },
    {
      "pattern": "v4"
    },
    {
      "pattern": "v5"
    },
    {
      "list": "code",
      "pattern": "ln{i}"
    },
    {
      "list": "code",
      "pattern": "lc{i}"
    },
    {
      "list": "vars",
      "pattern": "v{i}s0"
    },
    {
      "list": "vars",
      "pattern": "v{i}s1"
    },
    {
      "list": "vars",
      "pattern": "v{i}s2"
    },
    {
      "list": "vars",
      "pattern": "v{i}s3"
    }
  ],
  "question": "What does the code do, line by line?",
  "rules": [
    {
      "code": "code-line",
      "field": "line",
      "kind": "row-index",
      "message": "must index a supplied code line",
      "path": "snapshots",
      "source": "code"
    },
    {
      "code": "variable-count",
      "field": "values",
      "kind": "row-length",
      "message": "needs one value per variable",
      "path": "snapshots",
      "source": "vars"
    }
  ],
  "schedule": {
    "profile": {
      "duration": 9.8,
      "steps": [
        [
          0,
          "It starts: total is 0."
        ],
        [
          1.8,
          "First pass: p is 5 and total becomes 5."
        ],
        [
          4,
          "Second: p is 10 and total, 15."
        ],
        [
          6,
          "Third: p is 20 and total, 35."
        ],
        [
          8,
          "It leaves the loop and prints 35."
        ]
      ]
    }
  },
  "use": "To follow the active line, recorded variable values and output of one execution."
};
export const schema: Readonly<Record<string, unknown>> = {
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
};
