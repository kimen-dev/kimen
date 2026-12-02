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
  "tag": "ki-scene-exponential",
  "whenNotToUse": "For a single series or when neither process compounds.",
  "whenToUse": "To compare growth by adding one and growth by doubling."
};
export const descriptor: SceneDescriptor = {
  "avoid": "For a single series or when neither process compounds.",
  "family": "time-and-change",
  "fields": {
    "compound": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "tr",
        "slot": "text"
      }
    },
    "day": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "day",
        "slot": "number"
      },
      "template": "{n}"
    },
    "linear": {
      "kind": "text",
      "max": 60,
      "min": 1,
      "nonblank": true,
      "required": true,
      "target": {
        "pattern": "tl",
        "slot": "text"
      }
    }
  },
  "id": "exponential",
  "name": "Exponential growth",
  "parts": [
    {
      "pattern": "tl"
    },
    {
      "pattern": "tr"
    },
    {
      "pattern": "nl"
    },
    {
      "pattern": "nr"
    },
    {
      "pattern": "day"
    },
    {
      "pattern": "l0"
    },
    {
      "pattern": "l1"
    },
    {
      "pattern": "l2"
    },
    {
      "pattern": "l3"
    },
    {
      "pattern": "l4"
    },
    {
      "pattern": "l5"
    },
    {
      "pattern": "l6"
    },
    {
      "pattern": "r0"
    },
    {
      "pattern": "r1"
    },
    {
      "pattern": "r2"
    },
    {
      "pattern": "r3"
    },
    {
      "pattern": "r4"
    },
    {
      "pattern": "r5"
    },
    {
      "pattern": "r6"
    },
    {
      "pattern": "r7"
    },
    {
      "pattern": "r8"
    },
    {
      "pattern": "r9"
    },
    {
      "pattern": "r10"
    },
    {
      "pattern": "r11"
    },
    {
      "pattern": "r12"
    },
    {
      "pattern": "r13"
    },
    {
      "pattern": "r14"
    },
    {
      "pattern": "r15"
    },
    {
      "pattern": "r16"
    },
    {
      "pattern": "r17"
    },
    {
      "pattern": "r18"
    },
    {
      "pattern": "r19"
    },
    {
      "pattern": "r20"
    },
    {
      "pattern": "r21"
    },
    {
      "pattern": "r22"
    },
    {
      "pattern": "r23"
    },
    {
      "pattern": "r24"
    },
    {
      "pattern": "r25"
    },
    {
      "pattern": "r26"
    },
    {
      "pattern": "r27"
    },
    {
      "pattern": "r28"
    },
    {
      "pattern": "r29"
    },
    {
      "pattern": "r30"
    },
    {
      "pattern": "r31"
    },
    {
      "pattern": "r32"
    },
    {
      "pattern": "r33"
    },
    {
      "pattern": "r34"
    },
    {
      "pattern": "r35"
    },
    {
      "pattern": "r36"
    },
    {
      "pattern": "r37"
    },
    {
      "pattern": "r38"
    },
    {
      "pattern": "r39"
    },
    {
      "pattern": "r40"
    },
    {
      "pattern": "r41"
    },
    {
      "pattern": "r42"
    },
    {
      "pattern": "r43"
    },
    {
      "pattern": "r44"
    },
    {
      "pattern": "r45"
    },
    {
      "pattern": "r46"
    },
    {
      "pattern": "r47"
    },
    {
      "pattern": "r48"
    },
    {
      "pattern": "r49"
    },
    {
      "pattern": "r50"
    },
    {
      "pattern": "r51"
    },
    {
      "pattern": "r52"
    },
    {
      "pattern": "r53"
    },
    {
      "pattern": "r54"
    },
    {
      "pattern": "r55"
    },
    {
      "pattern": "r56"
    },
    {
      "pattern": "r57"
    },
    {
      "pattern": "r58"
    },
    {
      "pattern": "r59"
    },
    {
      "pattern": "r60"
    },
    {
      "pattern": "r61"
    },
    {
      "pattern": "r62"
    },
    {
      "pattern": "r63"
    }
  ],
  "question": "Why does it get out of hand so fast?",
  "schedule": {
    "profile": {
      "duration": 8.4,
      "steps": [
        [
          0,
          "Two ways to grow, both starting at 1."
        ],
        [
          1.6,
          "At first they look alike: 2 and 2, 3 and 4."
        ],
        [
          3.8,
          "But doubling speeds up: 5 against 16."
        ],
        [
          5.8,
          "On day 6: 7 against 64."
        ]
      ]
    }
  },
  "use": "To compare growth by adding one and growth by doubling."
};
export const schema: Readonly<Record<string, unknown>> = {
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
};
