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
  "tag": "ki-scene-agent-loop",
  "whenNotToUse": "For next-token selection (token-stream) or a two-party exchange (exchange).",
  "whenToUse": "To explain one request, tool call, result and answer grounded in that result."
};
export const descriptor: SceneDescriptor = {
  "avoid": "For next-token selection (token-stream) or a two-party exchange (exchange).",
  "family": "code-and-ai",
  "fields": {
    "answer": {
      "kind": "text",
      "max": 60,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "anst",
        "slot": "text"
      }
    },
    "ask": {
      "kind": "text",
      "max": 60,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "u",
        "slot": "label"
      }
    },
    "call": {
      "kind": "text",
      "max": 60,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "call",
        "slot": "label"
      }
    },
    "callTitle": {
      "kind": "text",
      "max": 60,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "cl",
        "slot": "text"
      }
    },
    "model": {
      "kind": "text",
      "max": 60,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "mo",
        "slot": "label"
      }
    },
    "note": {
      "kind": "text",
      "max": 60,
      "target": {
        "pattern": "note",
        "slot": "text"
      }
    },
    "result": {
      "kind": "text",
      "max": 60,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "res",
        "slot": "label"
      }
    },
    "resultTitle": {
      "kind": "text",
      "max": 60,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "rl",
        "slot": "text"
      }
    },
    "tool": {
      "kind": "text",
      "max": 60,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "to",
        "slot": "label"
      }
    },
    "verbs": {
      "item": {
        "kind": "text",
        "max": 60,
        "nonblank": true,
        "required": true
      },
      "kind": "list",
      "max": 2,
      "min": 2,
      "required": true
    }
  },
  "id": "agent-loop",
  "name": "Agent loop",
  "parts": [
    {
      "pattern": "u"
    },
    {
      "pattern": "cl"
    },
    {
      "pattern": "call"
    },
    {
      "pattern": "rl"
    },
    {
      "pattern": "res"
    },
    {
      "pattern": "ans"
    },
    {
      "pattern": "anst"
    },
    {
      "pattern": "mo"
    },
    {
      "pattern": "to"
    },
    {
      "pattern": "dn"
    },
    {
      "pattern": "up"
    },
    {
      "pattern": "cl2"
    },
    {
      "pattern": "rl2"
    },
    {
      "pattern": "tk"
    },
    {
      "pattern": "note"
    }
  ],
  "question": "How does an agent use tools?",
  "schedule": {
    "profile": {
      "duration": 8.6,
      "steps": [
        [
          0,
          "You ask the agent for something."
        ],
        [
          1.8,
          "The model decides it needs a fact and calls a tool."
        ],
        [
          4,
          "The tool returns the result..."
        ],
        [
          6,
          "...and the model answers with it."
        ]
      ]
    }
  },
  "use": "To explain one request, tool call, result and answer grounded in that result."
};
export const schema: Readonly<Record<string, unknown>> = {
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
};
