// GENERATED FILE (spec 027, Art. I) — never edit by hand.
// Sources: packages/elements/generated/custom-elements.json and component.json opt-ins.
// Generator: packages/catalog/scripts/generate-catalog.mjs. The catalog-sync gate
// fails any drift between this artifact and a fresh regeneration.
import type { Catalog } from '../validate.js';

/**
 * What the boundary checks and the renderer writes: every entry, with a
 * custom element's guidance prose blank (catalog-guidance.ts holds it).
 */
export const catalogStructure: Catalog = {
  "catalogSchemaVersion": "1.12.0",
  "components": {
    "article": {
      "description": "A native article landmark for catalog content.",
      "events": {},
      "props": {
        "aria-label": {"description":"The accessible name for this region.","type":"string"},
        "data-ki-block-layout": {"description":"A named layout used in an expanded Kimen page pattern.","type":"enum","values":["reading"]}
      },
      "slots": {
        "": "The content of this region."
      },
      "tag": "article",
      "whenNotToUse": "Use a div for layout without a landmark. Never bind an action.",
      "whenToUse": "Contain a self-contained document or a report."
    },
    "aside": {
      "description": "A native aside landmark for catalog content.",
      "events": {},
      "props": {
        "aria-label": {"description":"The accessible name for this region.","type":"string"},
        "data-ki-block-layout": {"description":"A named layout used in an expanded Kimen page pattern.","type":"enum","values":["panel"]}
      },
      "slots": {
        "": "The content of this region."
      },
      "tag": "aside",
      "whenNotToUse": "Use a div for layout without a landmark. Never bind an action.",
      "whenToUse": "Provide supporting content such as help for the current page."
    },
    "caption": {
      "description": "The native caption of a table (`<caption>`): its title, which names the table for assistive technology.",
      "events": {},
      "props": {},
      "slots": {
        "": "Text, with optional `strong` and `em` children. No other element: headings, paragraphs, layout, images and components are rejected as invalid-child."
      },
      "tag": "caption",
      "whenNotToUse": "Do not use it outside a table, after its thead or tbody, or twice in one table. Never bind an action.",
      "whenToUse": "Title every table, as its first child, so the table has an accessible name."
    },
    "div": {
      "description": "A native layout container (`<div>`) that lays its children out as a flex column or row, separated by a spacing token. It has no visual identity of its own: no background, border or padding.",
      "events": {},
      "props": {
        "align": {"default":"stretch","description":"Cross-axis alignment of the children (flow-relative: `start` follows the writing direction).","type":"enum","values":["start","center","end","stretch"]},
        "data-ki-block-layout": {"description":"A named layout used in an expanded Kimen page pattern.","type":"enum","values":["body","state-content","settings-grid","settings-content","settings-back","settings-item","pricing-header","plan-grid","visually-hidden","metrics","plots","panel","pane","bar","compact-only","workspace-fixed","welcome-content","fields","form-actions","record-row","record-back","onboarding-grid"]},
        "direction": {"default":"column","description":"Main axis: `column` stacks the children in the block direction, `row` lines them up in the inline direction.","type":"enum","values":["column","row"]},
        "gap": {"default":"md","description":"Space between the children, one of the spacing token steps (`--ki-space-<step>`): zero, xs, sm, md, lg, xl, 3xl or 7xl.","type":"enum","values":["zero","xs","sm","md","lg","xl","3xl","7xl"]},
        "justify": {"default":"start","description":"Main-axis distribution of the children (flow-relative).","type":"enum","values":["start","center","end","space-between"]},
        "wrap": {"default":false,"description":"Whether the children wrap onto further lines when they do not fit.","type":"boolean"}
      },
      "slots": {
        "": "The children, laid out in order: text, native primitives and catalog components."
      },
      "tag": "div",
      "whenNotToUse": "Do not use it as a card, a panel with a surface, a list or a clickable area (use ki-card, ki-list or ki-button). Never bind an action.",
      "whenToUse": "Group content into a column or a row: the root of a generated panel, a toolbar of buttons, a figure next to its caption."
    },
    "em": {
      "description": "Native stress emphasis (`<em>`) inside a heading, a paragraph or another emphasis element.",
      "events": {},
      "props": {},
      "slots": {
        "": "Text, with optional `strong` and `em` children. No other element: headings, paragraphs, layout, images and components are rejected as invalid-child."
      },
      "tag": "em",
      "whenNotToUse": "Do not use it for whole paragraphs, for headings or merely to italicize. Never bind an action.",
      "whenToUse": "Stress one word or phrase so a sentence reads with its intended emphasis."
    },
    "h1": {
      "description": "A native level-1 heading (`<h1>`) that takes the host page's typography.",
      "events": {},
      "props": {},
      "slots": {
        "": "Text, with optional `strong` and `em` children. No other element: headings, paragraphs, layout, images and components are rejected as invalid-child."
      },
      "tag": "h1",
      "whenNotToUse": "Use headings for document structure. Do not skip levels or bind an action.",
      "whenToUse": "Title a standalone generated page. Use h2 or lower within a host page."
    },
    "h2": {
      "description": "A native level-2 heading (`<h2>`) that takes the host page's typography.",
      "events": {},
      "props": {},
      "slots": {
        "": "Text, with optional `strong` and `em` children. No other element: headings, paragraphs, layout, images and components are rejected as invalid-child."
      },
      "tag": "h2",
      "whenNotToUse": "Use headings for document structure. Do not skip levels or bind an action.",
      "whenToUse": "Title a generated panel or one of its main sections; use h3 and h4 for subsections, in order."
    },
    "h3": {
      "description": "A native level-3 heading (`<h3>`) that takes the host page's typography.",
      "events": {},
      "props": {},
      "slots": {
        "": "Text, with optional `strong` and `em` children. No other element: headings, paragraphs, layout, images and components are rejected as invalid-child."
      },
      "tag": "h3",
      "whenNotToUse": "Use headings for document structure. Do not skip levels or bind an action.",
      "whenToUse": "Title a subsection under an h2, such as the heading of one card or group."
    },
    "h4": {
      "description": "A native level-4 heading (`<h4>`) that takes the host page's typography.",
      "events": {},
      "props": {},
      "slots": {
        "": "Text, with optional `strong` and `em` children. No other element: headings, paragraphs, layout, images and components are rejected as invalid-child."
      },
      "tag": "h4",
      "whenNotToUse": "Use headings for document structure. Do not skip levels or bind an action.",
      "whenToUse": "Title a subsection under an h3, the deepest level a generated panel may use."
    },
    "img": {
      "description": "A native image (`<img>`) loaded from a URL that passes the URL policy. It is sent without a referrer and never grows wider than its container.",
      "events": {},
      "props": {
        "alt": {"allowEmpty":true,"description":"The text alternative: what the image shows, for people who cannot see it. Exactly \"\" marks a decorative image that assistive technology skips; white space alone is rejected.","required":true,"type":"string"},
        "height": {"description":"Intrinsic height in CSS pixels, a hint that reserves the aspect ratio before the image loads.","maximum":4096,"minimum":1,"type":"number"},
        "src": {"description":"The image URL: http(s) or a relative reference, and an allowed origin when the host declares origins. javascript:, data: and blob: URLs are rejected.","format":"url","required":true,"type":"string"},
        "width": {"description":"Intrinsic width in CSS pixels, a hint that reserves the aspect ratio before the image loads; the image still shrinks to fit its container.","maximum":4096,"minimum":1,"type":"number"}
      },
      "slots": {},
      "tag": "img",
      "whenNotToUse": "Do not use it for avatars (ki-avatar), for icons inside controls, for text set as an image, or as a button. Never bind an action.",
      "whenToUse": "Show a chart, a photo or an illustration that carries content (describe it in alt) or decoration (alt \"\")."
    },
    "ki-accordion": {
      "description": "",
      "events": {},
      "props": {
        "exclusive": {"type":"boolean","description":"","default":false}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-accordion",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-ai-label": {
      "description": "",
      "events": {
        "ki-revert": ""
      },
      "props": {
        "explanation": {"type":"string","description":""},
        "generated-at": {"type":"string","description":""},
        "generated-at-label": {"type":"string","description":"","default":"Generated"},
        "label": {"type":"string","description":"","default":"AI"},
        "model": {"type":"string","description":""},
        "model-label": {"type":"string","description":"","default":"Model:"},
        "popover-label": {"type":"string","description":"","default":"About this content"},
        "revert-label": {"type":"string","description":"","default":"Revert to my text"},
        "revertible": {"type":"boolean","description":"","default":false},
        "size": {"type":"enum","values":["md","sm"],"description":"","default":"sm"},
        "trigger-label": {"type":"string","description":"","default":"AI-generated: about this content"}
      },
      "slots": {},
      "tag": "ki-ai-label",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-alert": {
      "description": "",
      "events": {
        "ki-dismiss": ""
      },
      "props": {
        "dismiss-label": {"type":"string","description":"","default":"Dismiss"},
        "dismissed": {"type":"boolean","description":"","default":false},
        "dismissible": {"type":"boolean","description":"","default":false},
        "heading": {"type":"string","description":""},
        "layout": {"type":"enum","values":["inline","stacked"],"description":"","default":"inline"},
        "tone": {"type":"enum","values":["danger","info","neutral","success","warning"],"description":"","default":"neutral"}
      },
      "slots": {
        "": "",
        "actions": "",
        "icon": ""
      },
      "tag": "ki-alert",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-app-shell": {
      "actionDetails": {
        "ki-app-shell-change": {"collapsed":{"type":"boolean"}}
      },
      "description": "",
      "events": {
        "ki-app-shell-change": ""
      },
      "props": {
        "aside": {"type":"boolean","description":"","default":false},
        "aside-label": {"type":"string","description":"","default":"Related content"},
        "close-navigation-label": {"type":"string","description":"","default":"Close navigation"},
        "collapse-at": {"type":"string","description":"","default":"760px"},
        "collapsed": {"type":"boolean","description":"","default":false},
        "embedded": {"type":"boolean","description":"","default":false},
        "label": {"type":"string","description":"","default":""},
        "navigation-label": {"type":"string","description":"","default":"Navigation"},
        "skip-label": {"type":"string","description":"","default":"Skip to main content"}
      },
      "slots": {
        "": "",
        "aside": "",
        "header": "",
        "mobile-nav": "",
        "nav": "",
        "skip": ""
      },
      "tag": "ki-app-shell",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-artifact": {
      "actionDetails": {
        "ki-version-change": {"heading":{"type":"string","maxLength":300},"kind":{"type":"string","maxLength":128},"version":{"type":"number"}},
        "ki-download": {"heading":{"type":"string","maxLength":300},"kind":{"type":"string","maxLength":128},"version":{"type":"number"}},
        "ki-open": {"heading":{"type":"string","maxLength":300},"kind":{"type":"string","maxLength":128},"version":{"type":"number"}}
      },
      "description": "",
      "events": {
        "ki-copy": "",
        "ki-download": "",
        "ki-open": "",
        "ki-version-change": ""
      },
      "props": {
        "code-label": {"type":"string","description":"","default":"Code"},
        "copied-label": {"type":"string","description":"","default":"Copied"},
        "copy-error-label": {"type":"string","description":"","default":"Couldn't copy"},
        "copy-label": {"type":"string","description":"","default":"Copy code"},
        "download-label": {"type":"string","description":"","default":"Download"},
        "empty-label": {"type":"string","description":"","default":"No content available"},
        "heading": {"type":"string","description":"","default":"","required":true},
        "hide-open": {"type":"boolean","description":"","default":false},
        "kind": {"type":"string","description":"","default":""},
        "label": {"type":"string","description":"","default":"Artifact"},
        "next-label": {"type":"string","description":"","default":"Next version"},
        "open-label": {"type":"string","description":"","default":"Open in a panel"},
        "preview-label": {"type":"string","description":"","default":"Preview"},
        "preview-only": {"type":"boolean","description":"","default":false},
        "previous-label": {"type":"string","description":"","default":"Previous version"},
        "src": {"type":"string","description":"","format":"url"},
        "srcdoc": {"type":"string","description":"","format":"text"},
        "subtitle": {"type":"string","description":""},
        "version": {"type":"number","description":"","default":1},
        "version-label": {"type":"string","description":"","default":"Version {version} of {versions}"},
        "versions": {"type":"number","description":"","default":1},
        "view": {"type":"enum","values":["code","preview"],"description":"","default":"preview"},
        "view-label": {"type":"string","description":"","default":"Show"}
      },
      "slots": {
        "after-download": "",
        "before-download": "",
        "preview": ""
      },
      "tag": "ki-artifact",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-audio": {
      "description": "",
      "events": {
        "ended": ""
      },
      "props": {
        "error-label": {"type":"string","description":"","default":"Audio could not be played"},
        "mute-label": {"type":"string","description":"","default":"Mute"},
        "pause-label": {"type":"string","description":"","default":"Pause"},
        "play-label": {"type":"string","description":"","default":"Play"},
        "rates": {"type":"string","description":"","default":"0.75,1,1.25,1.5,2"},
        "seek-label": {"type":"string","description":"","default":"Seek"},
        "speed-label": {"type":"string","description":"","default":"Playback speed"},
        "src": {"type":"string","description":"","required":true,"format":"url"},
        "time-label": {"type":"string","description":"","default":"{elapsed} of {duration}"},
        "title": {"type":"string","description":"","default":"Audio player"},
        "transcript-href": {"type":"string","description":"","format":"url"},
        "transcript-label": {"type":"string","description":"","default":"Read the transcript"},
        "unmute-label": {"type":"string","description":"","default":"Unmute"}
      },
      "slots": {
        "transcript": ""
      },
      "tag": "ki-audio",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-avatar": {
      "description": "",
      "events": {},
      "props": {
        "initials": {"type":"string","description":""},
        "label": {"type":"string","description":""},
        "size": {"type":"enum","values":["lg","md","sm","xl","xs","xxs"],"description":"","default":"md"},
        "src": {"type":"string","description":"","format":"url"}
      },
      "slots": {
        "counter": "",
        "status": ""
      },
      "tag": "ki-avatar",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-avatar-group": {
      "description": "",
      "events": {},
      "props": {
        "max": {"type":"number","description":""},
        "size": {"type":"enum","values":["lg","md","sm","xl","xs","xxs"],"description":"","default":"md"}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-avatar-group",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-badge": {
      "description": "",
      "events": {},
      "props": {
        "size": {"type":"enum","values":["md","sm","xs"],"description":"","default":"md"},
        "tone": {"type":"enum","values":["danger","info","neutral","success","warning"],"description":"","default":"neutral"}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-badge",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-board": {
      "actionDetails": {
        "ki-card-move": {"id":{"type":"string","maxLength":128},"from":{"type":"string","maxLength":128},"to":{"type":"string","maxLength":128},"index":{"type":"number"}}
      },
      "description": "",
      "events": {
        "ki-card-move": ""
      },
      "props": {
        "cancel-label": {"type":"string","description":"","default":"Move cancelled: {card}"},
        "destination-label": {"type":"string","description":"","default":"{column}, position {position}"},
        "label": {"type":"string","description":"","default":"Board","required":true},
        "pickup-label": {"type":"string","description":"","default":"Picked up {card}"},
        "request-label": {"type":"string","description":"","default":"Move requested: {card} to {column}, position {position}"}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-board",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-board-card": {
      "description": "",
      "events": {},
      "props": {
        "card-id": {"type":"string","description":"","required":true},
        "heading": {"type":"string","description":"","required":true},
        "instructions-label": {"type":"string","description":"","default":"Use Space to pick up, arrows to choose a position, Space to drop, or Escape to cancel."},
        "menu-label": {"type":"string","description":"","default":"Move to: {card}"},
        "move-label": {"type":"string","description":"","default":"Move {card}"},
        "no-moves-label": {"type":"string","description":"","default":"No other positions"}
      },
      "slots": {
        "": "",
        "assignee": "",
        "labels": ""
      },
      "tag": "ki-board-card",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-board-column": {
      "description": "",
      "events": {
        "ki-card-add": ""
      },
      "props": {
        "add-label": {"type":"string","description":"","default":"Add to {column}"},
        "addable": {"type":"boolean","description":"","default":false},
        "column-id": {"type":"string","description":"","required":true},
        "count-label": {"type":"string","description":"","default":"{count} cards"},
        "label": {"type":"string","description":"","default":"","required":true},
        "limit-label": {"type":"string","description":"","default":"{count} cards, limit {limit}"},
        "over-limit-label": {"type":"string","description":"","default":"{count} cards, limit {limit}, over limit"},
        "singular-count-label": {"type":"string","description":""},
        "singular-limit-label": {"type":"string","description":""},
        "singular-over-limit-label": {"type":"string","description":""},
        "wip-limit": {"type":"number","description":"","minimum":0}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-board-column",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-breadcrumb": {
      "description": "",
      "events": {},
      "props": {
        "label": {"type":"string","description":"","default":"Breadcrumb"},
        "max-items": {"type":"number","description":""},
        "more-label": {"type":"string","description":"","default":"Show {n} more levels"}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-breadcrumb",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-breadcrumb-item": {
      "description": "",
      "events": {},
      "props": {
        "current": {"type":"boolean","description":"","default":false},
        "href": {"type":"string","description":"","format":"url"}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-breadcrumb-item",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-button": {
      "description": "",
      "events": {
        "ki-change": ""
      },
      "props": {
        "command": {"type":"enum","values":["close","request-close","show-modal"],"description":""},
        "commandfor": {"type":"string","description":""},
        "current": {"type":"boolean","description":"","default":false},
        "disabled": {"type":"boolean","description":"","default":false},
        "download": {"type":"string","description":""},
        "href": {"type":"string","description":"","format":"url"},
        "loading": {"type":"boolean","description":"","default":false},
        "loading-label": {"type":"string","description":"","default":"Loading"},
        "name": {"type":"string","description":""},
        "rel": {"type":"string","description":""},
        "selected": {"type":"boolean","description":"","default":false},
        "size": {"type":"enum","values":["lg","md","sm","xl","xs"],"description":"","default":"md"},
        "target": {"type":"string","description":""},
        "toggle": {"type":"boolean","description":"","default":false},
        "tone": {"type":"enum","values":["danger","neutral","success"],"description":"","default":"neutral"},
        "type": {"type":"enum","values":["button"],"description":"","default":"button"},
        "value": {"type":"string","description":""},
        "variant": {"type":"enum","values":["ghost","outline","primary","quaternary","secondary"],"description":"","default":"secondary","deprecatedValues":["tertiary"]}
      },
      "slots": {
        "": "",
        "end": "",
        "start": ""
      },
      "tag": "ki-button",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-button-group": {
      "description": "",
      "events": {},
      "props": {
        "attached": {"type":"boolean","description":"","default":false},
        "label": {"type":"string","description":"","required":true},
        "size": {"type":"enum","values":["lg","md","sm","xl","xs"],"description":""},
        "toolbar": {"type":"boolean","description":"","default":false}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-button-group",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-calendar": {
      "actionDetails": {
        "ki-event-activate": {"id":{"type":"string","maxLength":128}}
      },
      "description": "",
      "events": {
        "ki-event-activate": ""
      },
      "props": {
        "all-day-label": {"type":"string","description":"","default":"All day"},
        "continues-label": {"type":"string","description":"","default":"Continues"},
        "continues-until-label": {"type":"string","description":"","default":"Continues until {time}"},
        "date": {"type":"string","description":""},
        "day-label": {"type":"string","description":"","default":"Day"},
        "first-day-of-week": {"type":"number","description":"","minimum":0,"maximum":6},
        "locale": {"type":"string","description":""},
        "month-label": {"type":"string","description":"","default":"Month"},
        "more-label": {"type":"string","description":"","default":"+{count} more"},
        "next-label": {"type":"string","description":"","default":"Next period"},
        "previous-label": {"type":"string","description":"","default":"Previous period"},
        "today-label": {"type":"string","description":"","default":"Today"},
        "view": {"type":"enum","values":["day","month","week"],"description":"","default":"month"},
        "view-label": {"type":"string","description":"","default":"View"},
        "week-label": {"type":"string","description":"","default":"Week"}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-calendar",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-calendar-event": {
      "description": "",
      "events": {},
      "props": {
        "calendar": {"type":"string","description":""},
        "end": {"type":"string","description":""},
        "event-id": {"type":"string","description":"","required":true},
        "heading": {"type":"string","description":"","default":"","required":true},
        "start": {"type":"string","description":"","default":"","required":true}
      },
      "slots": {},
      "tag": "ki-calendar-event",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-card": {
      "description": "",
      "events": {
        "ki-activate": ""
      },
      "props": {
        "href": {"type":"string","description":"","format":"url"},
        "interactive": {"type":"boolean","description":"","default":false},
        "variant": {"type":"enum","values":["default","elevated","filled","outlined"],"description":"","default":"default"}
      },
      "slots": {
        "": "",
        "footer": "",
        "header": "",
        "media": ""
      },
      "tag": "ki-card",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-carousel": {
      "description": "",
      "events": {
        "ki-slide-change": ""
      },
      "props": {
        "autoplay": {"type":"number","description":"","minimum":1,"maximum":2147483647},
        "carousel-role-description": {"type":"string","description":"","default":"carousel"},
        "current": {"type":"number","description":"","default":1,"minimum":1},
        "label": {"type":"string","description":"","required":true},
        "layout": {"type":"enum","values":["full-screen","hero","multi-browse","single","uncontained"],"description":"","default":"single"},
        "loop": {"type":"boolean","description":"","default":false},
        "navigation": {"type":"boolean","description":"","default":true},
        "next-label": {"type":"string","description":"","default":"Next slide"},
        "pagination": {"type":"boolean","description":"","default":true},
        "pause-label": {"type":"string","description":"","default":"Pause"},
        "play-label": {"type":"string","description":"","default":"Play"},
        "position-label": {"type":"string","description":"","default":"Slide position"},
        "previous-label": {"type":"string","description":"","default":"Previous slide"},
        "slide-label": {"type":"string","description":"","default":"{index} of {count}"},
        "slide-role-description": {"type":"string","description":"","default":"slide"},
        "slides-per-move": {"type":"number","description":"","default":1,"minimum":1},
        "slides-per-view": {"type":"number","description":"","default":1,"minimum":1}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-carousel",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-carousel-item": {
      "description": "",
      "events": {},
      "props": {},
      "slots": {
        "": "",
        "preview": ""
      },
      "tag": "ki-carousel-item",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-chart": {
      "actionDetails": {
        "ki-select": {"category":{"type":"scalar","maxLength":1024},"series":{"type":"scalar","maxLength":1024},"value":{"type":"number"}}
      },
      "description": "",
      "activationEvent": "ki-select",
      "events": {
        "ki-select": ""
      },
      "props": {
        "axes": {"type":"string","structured":"chart-axes","description":""},
        "bin-width": {"type":"number","description":""},
        "bins": {"type":"number","description":""},
        "center-label": {"type":"string","description":""},
        "chart-role-label": {"type":"string","description":"","default":"chart"},
        "color": {"type":"string","structured":"chart-color","description":""},
        "compact": {"type":"boolean","description":"","default":false},
        "conversion-label": {"type":"string","description":"","default":"Continue"},
        "count-label": {"type":"string","description":"","default":"Count"},
        "data": {"type":"string","structured":"chart-data","format":"text","description":""},
        "dense-label": {"type":"string","description":"","default":"This chart has too many cells to plot. Open View data to read the values."},
        "description": {"type":"string","description":"","required":true},
        "domain": {"type":"string","structured":"chart-domain","description":""},
        "drop-off-label": {"type":"string","description":"","default":"Drop-off"},
        "empty-label": {"type":"string","description":"","default":"No data to display"},
        "heading": {"type":"string","description":"","required":true},
        "heading-level": {"type":"number","description":"","default":3},
        "hide-data-label": {"type":"string","description":"","default":"Hide data"},
        "high-label": {"type":"string","description":""},
        "highlight": {"type":"string","description":""},
        "href-field": {"type":"string","structured":"chart-field","description":""},
        "keyboard-label": {"type":"string","description":"","default":"Use the arrow keys to inspect values. Press Enter to select a value."},
        "label": {"type":"string","structured":"chart-field","description":""},
        "legend-label": {"type":"string","description":"","default":"Legend"},
        "line": {"type":"string","structured":"chart-line","description":""},
        "links": {"type":"string","structured":"chart-links","description":""},
        "low-label": {"type":"string","description":""},
        "markers": {"type":"string","structured":"chart-markers","description":""},
        "max": {"type":"number","description":""},
        "missing-value-label": {"type":"string","description":"","default":"—"},
        "no-data-label": {"type":"string","description":"","default":"No data"},
        "nodes": {"type":"string","structured":"chart-nodes","description":""},
        "orientation": {"type":"enum","values":["horizontal","vertical"],"description":"","default":"vertical"},
        "other-label": {"type":"string","description":"","default":"Other"},
        "range-label": {"type":"string","description":"","default":"Range"},
        "reference-label": {"type":"string","description":"","default":"Reference value"},
        "share-label": {"type":"string","description":"","default":"Share"},
        "size": {"type":"string","structured":"chart-size","description":""},
        "source-label": {"type":"string","description":"","default":"Source"},
        "stacked": {"type":"boolean","description":"","default":false},
        "statuses": {"type":"string","structured":"chart-statuses","description":""},
        "summary": {"type":"string","structured":"chart-field","description":""},
        "target-label": {"type":"string","description":"","default":"Target"},
        "total-label": {"type":"string","description":"","default":"Total"},
        "type": {"type":"enum","values":["area","bar","bar-list","combo","donut","funnel","heatmap","histogram","line","radar","sankey","scatter","tracker"],"description":"","required":true},
        "value-label": {"type":"string","description":"","default":"Value"},
        "view-data-label": {"type":"string","description":"","default":"View data"},
        "x": {"type":"string","structured":"chart-channel","description":""},
        "y": {"type":"string","structured":"chart-channel","description":""}
      },
      "slots": {},
      "tag": "ki-chart",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-checkbox": {
      "description": "",
      "events": {
        "change": ""
      },
      "props": {
        "checked": {"type":"boolean","description":"","default":false},
        "custom-error": {"type":"string","description":""},
        "disabled": {"type":"boolean","description":"","default":false},
        "error-text": {"type":"string","description":""},
        "help-text": {"type":"string","description":""},
        "indeterminate": {"type":"boolean","description":"","default":false},
        "label-hint": {"type":"string","description":""},
        "name": {"type":"string","description":""},
        "required": {"type":"boolean","description":"","default":false},
        "size": {"type":"enum","values":["lg","md","sm"],"description":"","default":"md"},
        "value": {"type":"string","description":""}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-checkbox",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-checkbox-group": {
      "description": "",
      "events": {
        "ki-change": ""
      },
      "props": {
        "custom-error": {"type":"string","description":""},
        "disabled": {"type":"boolean","description":"","default":false},
        "error-text": {"type":"string","description":""},
        "help-text": {"type":"string","description":""},
        "label": {"type":"string","description":"","required":true},
        "label-hidden": {"type":"boolean","description":"","default":false},
        "max": {"type":"number","description":""},
        "min": {"type":"number","description":""},
        "name": {"type":"string","description":""},
        "orientation": {"type":"enum","values":["horizontal","vertical"],"description":"","default":"vertical"}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-checkbox-group",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-checkpoint": {
      "actionDetails": {
        "ki-restore": {"id":{"type":"string","maxLength":128}}
      },
      "description": "",
      "activationEvent": "ki-restore",
      "events": {
        "ki-restore": ""
      },
      "props": {
        "cancel-label": {"type":"string","description":"","default":"Cancel"},
        "checkpoint-id": {"type":"string","description":""},
        "confirmation-label": {"type":"string","description":"","default":"Restore this checkpoint?"},
        "consequence": {"type":"string","description":""},
        "label": {"type":"string","description":"","required":true},
        "restorable": {"type":"boolean","description":"","default":false},
        "restore-label": {"type":"string","description":"","default":"Restore"},
        "result-label": {"type":"string","description":""},
        "time": {"type":"string","description":""}
      },
      "slots": {
        "details": ""
      },
      "tag": "ki-checkpoint",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-chip": {
      "description": "",
      "events": {
        "ki-activate": "",
        "ki-change": "",
        "ki-remove": ""
      },
      "props": {
        "disabled": {"type":"boolean","description":"","default":false},
        "removable": {"type":"boolean","description":"","default":false},
        "remove-aria-label": {"type":"string","description":""},
        "remove-label": {"type":"string","description":"","default":"Remove"},
        "reorder-help": {"type":"string","description":"","default":"Use Alt+Left or Alt+Right, or press this grip and then another to move the chip."},
        "reorder-label": {"type":"string","description":"","default":"Move"},
        "selected": {"type":"boolean","description":"","default":false},
        "size": {"type":"enum","values":["md","sm"],"description":"","default":"md"},
        "type": {"type":"enum","values":["assist","filter","input"],"description":""},
        "value": {"type":"string","description":"","default":""}
      },
      "slots": {
        "": "",
        "start": ""
      },
      "tag": "ki-chip",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-chip-group": {
      "description": "",
      "events": {
        "ki-reorder": ""
      },
      "props": {
        "focus-target": {"type":"string","description":"","format":"idref"},
        "label": {"type":"string","description":"","default":""},
        "reorder-announcement": {"type":"string","description":"","default":"{label} moved to position {position} of {total}."},
        "reorderable": {"type":"boolean","description":"","default":false},
        "type": {"type":"enum","values":["assist","filter","input"],"description":"","default":"filter"}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-chip-group",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-citation": {
      "description": "",
      "events": {},
      "props": {
        "label-template": {"type":"string","description":"","default":"Source {number}: {title}"},
        "ref": {"type":"string","description":"","required":true}
      },
      "slots": {},
      "tag": "ki-citation",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-code-block": {
      "description": "",
      "events": {
        "ki-copy": ""
      },
      "props": {
        "copied-label": {"type":"string","description":"","default":"Copied"},
        "copy-error-label": {"type":"string","description":"","default":"Couldn't copy"},
        "copy-label": {"type":"string","description":"","default":"Copy code"},
        "copyable": {"type":"boolean","description":"","default":true},
        "filename": {"type":"string","description":""},
        "header-hidden": {"type":"boolean","description":"","default":false},
        "highlight": {"type":"string","description":""},
        "highlight-label": {"type":"string","description":"","default":"Highlighted lines"},
        "label": {"type":"string","description":"","default":"Code"},
        "language": {"type":"string","description":""},
        "line-numbers": {"type":"boolean","description":"","default":false},
        "wrap": {"type":"boolean","description":"","default":false}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-code-block",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-code-input": {
      "description": "",
      "events": {
        "change": "",
        "input": "",
        "ki-complete": "",
        "ki-input": ""
      },
      "props": {
        "custom-error": {"type":"string","description":""},
        "disabled": {"type":"boolean","description":"","default":false},
        "error-text": {"type":"string","description":""},
        "help-text": {"type":"string","description":""},
        "label": {"type":"string","description":"","required":true},
        "length": {"type":"number","description":"","default":6,"minimum":4,"maximum":8},
        "name": {"type":"string","description":""},
        "required": {"type":"boolean","description":"","default":false},
        "size": {"type":"enum","values":["md","sm"],"description":"","default":"md"},
        "type": {"type":"enum","values":["alphanumeric","numeric"],"description":"","default":"numeric"},
        "value": {"type":"string","description":"","default":""}
      },
      "slots": {},
      "tag": "ki-code-input",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-color-picker": {
      "description": "",
      "activationEvent": "ki-change",
      "events": {
        "ki-change": ""
      },
      "props": {
        "area-label": {"type":"string","description":"","default":"Saturation and brightness"},
        "area-value-label": {"type":"string","description":"","default":"Saturation {saturation}%, brightness {brightness}%"},
        "brightness-label": {"type":"string","description":"","default":"Brightness"},
        "choose-label": {"type":"string","description":"","default":"Choose a colour"},
        "custom-error": {"type":"string","description":""},
        "disabled": {"type":"boolean","description":"","default":false},
        "format": {"type":"enum","values":["hex","hsl","oklch","rgb"],"description":"","default":"hex"},
        "hue-label": {"type":"string","description":"","default":"Hue"},
        "inline": {"type":"boolean","description":"","default":false},
        "input-label": {"type":"string","description":"","default":"Hex or OKLCH"},
        "invalid-label": {"type":"string","description":"","default":"Enter a colour such as #bc4c26 or oklch(0.6 0.16 38)."},
        "label": {"type":"string","description":"","default":"Colour","required":true},
        "name": {"type":"string","description":""},
        "required": {"type":"boolean","description":"","default":false},
        "required-label": {"type":"string","description":"","default":"Choose a colour."},
        "saturation-label": {"type":"string","description":"","default":"Saturation"},
        "swatches": {"type":"string","description":"","default":""},
        "swatches-label": {"type":"string","description":"","default":"Swatches"},
        "value": {"type":"string","description":"","default":""}
      },
      "slots": {},
      "tag": "ki-color-picker",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-combobox": {
      "description": "",
      "activationEvent": "change",
      "events": {
        "change": "",
        "input": "",
        "ki-input": ""
      },
      "props": {
        "add-label": {"type":"string","description":"","default":"Add “{text}”"},
        "allow-custom": {"type":"boolean","description":"","default":false},
        "custom-error": {"type":"string","description":""},
        "disabled": {"type":"boolean","description":"","default":false},
        "empty-label": {"type":"string","description":"","default":"No results"},
        "error-text": {"type":"string","description":""},
        "filter": {"type":"enum","values":["contains","none","starts-with"],"description":"","default":"contains"},
        "help-text": {"type":"string","description":""},
        "label": {"type":"string","description":"","required":true},
        "label-hidden": {"type":"boolean","description":"","default":false},
        "loading": {"type":"boolean","description":"","default":false},
        "loading-label": {"type":"string","description":"","default":"Loading results"},
        "multiple": {"type":"boolean","description":"","default":false},
        "name": {"type":"string","description":""},
        "placeholder": {"type":"string","description":"","default":""},
        "remove-label": {"type":"string","description":"","default":"Remove {label}"},
        "required": {"type":"boolean","description":"","default":false},
        "result-count-label": {"type":"string","description":"","default":"{count} results"},
        "result-one-label": {"type":"string","description":"","default":"1 result"},
        "value": {"type":"string","description":"","default":""}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-combobox",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-command": {
      "description": "",
      "events": {},
      "props": {
        "group": {"type":"string","description":"","default":""},
        "icon-name": {"type":"string","description":"","default":""},
        "shortcut": {"type":"string","description":"","default":""},
        "value": {"type":"string","description":"","default":"","required":true}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-command",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-command-palette": {
      "actionDetails": {
        "ki-command": {"id":{"type":"string","maxLength":1024}}
      },
      "description": "",
      "activationEvent": "ki-command",
      "events": {
        "ki-command": ""
      },
      "props": {
        "close-label": {"type":"string","description":"","default":"Close"},
        "empty-label": {"type":"string","description":"","default":"No commands match."},
        "escape-label": {"type":"string","description":"","default":"Esc"},
        "heading": {"type":"string","description":"","default":"Command palette"},
        "move-label": {"type":"string","description":"","default":"Move"},
        "open": {"type":"boolean","description":"","default":false},
        "placeholder": {"type":"string","description":"","default":"Type a command or search…"},
        "recent-label": {"type":"string","description":"","default":"Recent"},
        "results-label": {"type":"string","description":"","default":"Commands"},
        "run-label": {"type":"string","description":"","default":"Run"},
        "search-label": {"type":"string","description":"","default":"Command"},
        "shortcut": {"type":"string","description":"","default":"Mod+K"},
        "value": {"type":"string","description":"","default":""}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-command-palette",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-confirmation": {
      "description": "",
      "events": {
        "ki-approve": "",
        "ki-deny": ""
      },
      "props": {
        "action": {"type":"string","description":"","required":true,"format":"text"},
        "approve-label": {"type":"string","description":"","required":true},
        "approved-label": {"type":"string","description":"","default":"Approved"},
        "consequence": {"type":"string","description":""},
        "denied-label": {"type":"string","description":"","default":"Denied"},
        "deny-label": {"type":"string","description":"","required":true},
        "expired-label": {"type":"string","description":"","default":"Expired"},
        "heading": {"type":"string","description":"","required":true},
        "remember": {"type":"boolean","description":"","default":false},
        "remember-label": {"type":"string","description":"","default":"Allow this action for the rest of this conversation"},
        "resolved-at": {"type":"string","description":""},
        "resolved-by": {"type":"string","description":""},
        "state": {"type":"enum","values":["approved","denied","expired","pending"],"description":"","default":"pending"},
        "tone": {"type":"enum","values":["danger","neutral"],"description":"","default":"neutral"}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-confirmation",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-context-meter": {
      "description": "",
      "activationEvent": "ki-compact",
      "events": {
        "ki-compact": ""
      },
      "props": {
        "breakdown-label": {"type":"string","description":"","default":"Context window"},
        "compact-label": {"type":"string","description":"","default":"Compact conversation"},
        "compactable": {"type":"boolean","description":"","default":false},
        "free-label": {"type":"string","description":"","default":"Free"},
        "label": {"type":"string","description":"","default":"Context used"},
        "max": {"type":"number","description":"","default":0,"required":true},
        "other-label": {"type":"string","description":"","default":"Other"},
        "segments": {"type":"string","description":""},
        "usage-label": {"type":"string","description":"","default":"{percent} of {max} tokens"},
        "used": {"type":"number","description":"","default":0,"required":true},
        "warn-at": {"type":"number","description":"","default":0.85},
        "warning-label": {"type":"string","description":"","default":"Almost full"}
      },
      "slots": {},
      "tag": "ki-context-meter",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-conversation": {
      "description": "",
      "events": {},
      "props": {
        "jump-label": {"type":"string","description":"","default":"Jump to latest"},
        "label": {"type":"string","description":"","default":"Conversation"},
        "stick-to-bottom": {"type":"boolean","description":"","default":false}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-conversation",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-conversation-list": {
      "actionDetails": {
        "ki-open-conversation": {"id":{"type":"string","maxLength":128}}
      },
      "description": "",
      "activationEvent": "ki-open-conversation",
      "events": {
        "ki-open-conversation": ""
      },
      "props": {
        "cancel-label": {"type":"string","description":"","default":"Cancel"},
        "confirm-delete-label": {"type":"string","description":"","default":"Delete this conversation?"},
        "current": {"type":"string","description":""},
        "delete-label": {"type":"string","description":"","default":"Delete"},
        "empty-label": {"type":"string","description":"","default":"No conversations"},
        "items": {"type":"string","description":""},
        "label": {"type":"string","description":"","default":"Chats"},
        "locale": {"type":"string","description":""},
        "name-label": {"type":"string","description":"","default":"Chat name"},
        "new-label": {"type":"string","description":"","default":"New chat"},
        "options-label": {"type":"string","description":"","default":"Options for"},
        "pin-label": {"type":"string","description":"","default":"Pin"},
        "pinned-label": {"type":"string","description":"","default":"Pinned"},
        "read-only": {"type":"boolean","description":"","default":false},
        "recent-label": {"type":"string","description":"","default":"Previous 7 days"},
        "rename-label": {"type":"string","description":"","default":"Rename"},
        "running-label": {"type":"string","description":"","default":"Agent working"},
        "search-label": {"type":"string","description":"","default":"Search chats"},
        "searchable": {"type":"boolean","description":"","default":false},
        "today-label": {"type":"string","description":"","default":"Today"},
        "unpin-label": {"type":"string","description":"","default":"Unpin"},
        "yesterday-label": {"type":"string","description":"","default":"Yesterday"}
      },
      "slots": {},
      "tag": "ki-conversation-list",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-copy-button": {
      "description": "",
      "events": {
        "ki-copy": ""
      },
      "props": {
        "copied-label": {"type":"string","description":"","default":"Copied"},
        "copy-error-label": {"type":"string","description":"","default":"Couldn't copy"},
        "feedback-duration": {"type":"number","description":"","default":1500,"minimum":0},
        "from": {"type":"string","description":"","format":"idref"},
        "icon-name": {"type":"string","description":""},
        "label": {"type":"string","description":"","default":"Copy"},
        "size": {"type":"enum","values":["lg","md","sm","xl","xs"],"description":"","default":"md"},
        "value": {"type":"string","description":""},
        "variant": {"type":"enum","values":["ghost","outline","primary","quaternary","secondary"],"description":"","default":"quaternary"}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-copy-button",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-counter": {
      "description": "",
      "events": {},
      "props": {
        "dot": {"type":"boolean","description":"","default":false},
        "for": {"type":"string","description":"","format":"idref"},
        "max": {"type":"number","description":"","default":99},
        "tone": {"type":"enum","values":["danger","neutral","primary","success"],"description":"","default":"danger"},
        "value": {"type":"number","description":""}
      },
      "slots": {},
      "tag": "ki-counter",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-data-table": {
      "actionDetails": {
        "ki-bulk-action": {"action":{"type":"string","maxLength":128},"keys":{"type":"string","maxLength":128,"maxItems":100}},
        "ki-query-change": {"q":{"type":"string","maxLength":1024},"filters":{"type":"string","maxLength":128,"maxItems":100},"sort":{"type":"object","nullable":true,"fields":{"key":{"type":"string","maxLength":128},"direction":{"type":"string","maxLength":10,"values":["ascending","descending"]}}},"page":{"type":"positive-integer"}},
        "ki-row-action": {"action":{"type":"string","maxLength":128},"key":{"type":"string","maxLength":128}},
        "ki-row-activate": {"key":{"type":"string","maxLength":128}},
        "ki-selection-change": {"keys":{"type":"string","maxLength":128,"maxItems":100}}
      },
      "description": "",
      "activationEvent": "ki-row-activate",
      "events": {
        "ki-bulk-action": "",
        "ki-query-change": "",
        "ki-row-action": "",
        "ki-row-activate": "",
        "ki-selection-change": ""
      },
      "props": {
        "actions-label": {"type":"string","description":"","default":"Actions"},
        "activatable": {"type":"boolean","description":"","default":false},
        "bulk-actions": {"type":"string","description":""},
        "bulk-actions-label": {"type":"string","description":"","default":"Bulk actions"},
        "caption": {"type":"string","description":"","default":"","required":true},
        "clear-filters-label": {"type":"string","description":"","default":"Clear filters"},
        "clear-selection-label": {"type":"string","description":"","default":"Clear selection"},
        "columns": {"type":"string","description":"","required":true},
        "compact-page-label": {"type":"string","description":"","default":"Page {page} of {pages}"},
        "density": {"type":"enum","values":["compact","default"],"description":"","default":"default"},
        "empty-description-label": {"type":"string","description":"","default":"Check the spelling or remove a filter."},
        "empty-label": {"type":"string","description":"","default":"No matching rows"},
        "filter": {"type":"string","description":""},
        "grid-label": {"type":"string","description":"","default":"Data table"},
        "loading": {"type":"boolean","description":"","default":false},
        "loading-label": {"type":"string","description":"","default":"Loading records"},
        "next-page-label": {"type":"string","description":"","default":"Next page"},
        "page-label": {"type":"string","description":"","default":"Page {page}"},
        "page-size": {"type":"number","description":"","default":5,"minimum":1,"maximum":100},
        "pagination-label": {"type":"string","description":"","default":"Table pages"},
        "previous-page-label": {"type":"string","description":"","default":"Previous page"},
        "result-count-label": {"type":"string","description":"","default":"Showing {from}–{to} of {total}"},
        "row-actions": {"type":"string","description":""},
        "row-actions-label": {"type":"string","description":"","default":"Actions for {row}"},
        "row-selection-label": {"type":"string","description":"","default":"Select {row}"},
        "rows": {"type":"string","description":"","required":true},
        "search-label": {"type":"string","description":"","default":"Search records"},
        "search-placeholder-label": {"type":"string","description":"","default":"Search"},
        "select-all-label": {"type":"string","description":"","default":"Select all rows on this page"},
        "selectable": {"type":"boolean","description":"","default":false},
        "selection-count-label": {"type":"string","description":"","default":"{count} selected"},
        "server": {"type":"boolean","description":"","default":false},
        "sticky-header": {"type":"boolean","description":"","default":false},
        "tones": {"type":"string","description":""},
        "total": {"type":"number","description":"","minimum":0},
        "trend-label": {"type":"string","description":"","default":"Trend: {values}"}
      },
      "slots": {
        "toolbar": ""
      },
      "tag": "ki-data-table",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-date-picker": {
      "description": "",
      "events": {
        "change": "",
        "input": "",
        "ki-change": ""
      },
      "props": {
        "apply-label": {"type":"string","description":"","default":"Apply"},
        "cancel-label": {"type":"string","description":"","default":"Cancel"},
        "change-label": {"type":"string","description":"","default":"Change date, {date}"},
        "choose-label": {"type":"string","description":"","default":"Choose date"},
        "confirm": {"type":"boolean","description":"","default":false},
        "custom-error": {"type":"string","description":""},
        "disabled": {"type":"boolean","description":"","default":false},
        "error-text": {"type":"string","description":""},
        "first-day-of-week": {"type":"number","description":"","minimum":0,"maximum":6},
        "help-text": {"type":"string","description":""},
        "invalid-date-label": {"type":"string","description":"","default":"Enter a valid date within the allowed range."},
        "label": {"type":"string","description":"","required":true},
        "label-hidden": {"type":"boolean","description":"","default":false},
        "locale": {"type":"string","description":""},
        "max": {"type":"string","description":""},
        "min": {"type":"string","description":""},
        "mode": {"type":"enum","values":["range","single"],"description":"","default":"single"},
        "name": {"type":"string","description":""},
        "next-month-label": {"type":"string","description":"","default":"Next month"},
        "previous-month-label": {"type":"string","description":"","default":"Previous month"},
        "required": {"type":"boolean","description":"","default":false},
        "value": {"type":"string","description":"","default":""}
      },
      "slots": {},
      "tag": "ki-date-picker",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-description": {
      "description": "",
      "events": {},
      "props": {
        "name": {"type":"string","description":"","default":"","required":true}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-description",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-description-list": {
      "description": "",
      "events": {},
      "props": {
        "density": {"type":"enum","values":["compact","default"],"description":"","default":"default"},
        "label": {"type":"string","description":"","default":"","required":true},
        "layout": {"type":"enum","values":["columns","rows"],"description":"","default":"rows"}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-description-list",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-details": {
      "description": "",
      "events": {
        "ki-toggle": ""
      },
      "props": {
        "disabled": {"type":"boolean","description":"","default":false},
        "name": {"type":"string","description":""},
        "open": {"type":"boolean","description":"","default":false},
        "summary": {"type":"string","description":""}
      },
      "slots": {
        "": "",
        "summary": ""
      },
      "tag": "ki-details",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-diagram": {
      "description": "",
      "events": {},
      "props": {
        "copied-label": {"type":"string","description":"","default":"Copied"},
        "copy-error-label": {"type":"string","description":"","default":"Couldn't copy source"},
        "copy-label": {"type":"string","description":"","default":"Copy source"},
        "description": {"type":"string","description":"","required":true},
        "diagram-label": {"type":"string","description":"","default":"Diagram"},
        "download-label": {"type":"string","description":"","default":"Download SVG"},
        "error-line-label": {"type":"string","description":"","default":"Line {line}"},
        "heading": {"type":"string","description":"","required":true},
        "heading-level": {"type":"number","description":"","default":3,"minimum":2,"maximum":6},
        "invalid-source-label": {"type":"string","description":"","default":"Unsupported or incomplete diagram syntax."},
        "missing-metadata-label": {"type":"string","description":"","default":"Provide a diagram heading and description."},
        "source": {"type":"string","description":"","required":true},
        "source-label": {"type":"string","description":"","default":"Source"},
        "source-limit-label": {"type":"string","description":"","default":"The diagram source is too long."},
        "view": {"type":"enum","values":["diagram","source"],"description":"","default":"diagram"},
        "view-label": {"type":"string","description":"","default":"Show"}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-diagram",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-dialog": {
      "description": "",
      "events": {
        "ki-close": "",
        "ki-confirm": ""
      },
      "props": {
        "close-label": {"type":"string","description":"","default":"Close"},
        "close-on-backdrop": {"type":"boolean","description":"","default":false},
        "confirm-label": {"type":"string","description":""},
        "description": {"type":"string","description":""},
        "fullscreen": {"type":"enum","values":["always","compact","never"],"description":"","default":"never"},
        "heading": {"type":"string","description":"","required":true},
        "open": {"type":"boolean","description":"","default":false}
      },
      "slots": {
        "": "",
        "footer": ""
      },
      "tag": "ki-dialog",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-diff": {
      "description": "",
      "events": {
        "ki-accept": "",
        "ki-reject": ""
      },
      "props": {
        "accept-label": {"type":"string","description":"","default":"Accept"},
        "actions": {"type":"boolean","description":"","default":false},
        "added-label": {"type":"string","description":"","default":"Added"},
        "change-label": {"type":"string","description":"","default":"Change"},
        "empty-label": {"type":"string","description":"","default":"No lines"},
        "filename": {"type":"string","description":""},
        "hide-context-label": {"type":"string","description":"","default":"Hide unchanged lines"},
        "invalid-patch-label": {"type":"string","description":"","default":"Invalid unified patch"},
        "label": {"type":"string","description":"","default":"Changes"},
        "layout": {"type":"enum","values":["split","unified"],"description":"","default":"unified"},
        "layout-label": {"type":"string","description":"","default":"Layout"},
        "more-label": {"type":"string","description":"","default":"Show more"},
        "new": {"type":"string","description":"","default":""},
        "new-line-label": {"type":"string","description":"","default":"New line"},
        "old": {"type":"string","description":"","default":""},
        "old-line-label": {"type":"string","description":"","default":"Old line"},
        "patch": {"type":"string","description":""},
        "previous-label": {"type":"string","description":"","default":"Previous rows"},
        "reject-label": {"type":"string","description":"","default":"Reject"},
        "removed-label": {"type":"string","description":"","default":"Removed"},
        "show-context-label": {"type":"string","description":"","default":"Show unchanged lines"},
        "source-label": {"type":"string","description":"","default":"Source"},
        "split-label": {"type":"string","description":"","default":"Split"},
        "unified-label": {"type":"string","description":"","default":"Unified"},
        "unresolved-label": {"type":"string","description":"","default":"Unresolved lines"}
      },
      "slots": {},
      "tag": "ki-diff",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-divider": {
      "description": "",
      "events": {},
      "props": {
        "orientation": {"type":"enum","values":["horizontal","vertical"],"description":"","default":"horizontal"}
      },
      "slots": {},
      "tag": "ki-divider",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-drawer": {
      "description": "",
      "events": {
        "ki-close": ""
      },
      "props": {
        "close-label": {"type":"string","description":"","default":"Close"},
        "close-on-backdrop": {"type":"boolean","description":"","default":true},
        "heading": {"type":"string","description":"","required":true},
        "modal": {"type":"boolean","description":"","default":true},
        "open": {"type":"boolean","description":"","default":false},
        "placement": {"type":"enum","values":["bottom","end","start"],"description":"","default":"end"},
        "size": {"type":"string","description":""}
      },
      "slots": {
        "": "",
        "footer": "",
        "header-actions": ""
      },
      "tag": "ki-drawer",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-empty-state": {
      "description": "",
      "events": {},
      "props": {
        "announce": {"type":"boolean","description":"","default":false},
        "heading": {"type":"string","description":"","required":true},
        "heading-level": {"type":"number","description":"","default":3,"minimum":2,"maximum":6},
        "icon-name": {"type":"string","description":""},
        "size": {"type":"enum","values":["md","sm"],"description":"","default":"md"},
        "surface": {"type":"enum","values":["card","none"],"description":"","default":"none"},
        "tone": {"type":"enum","values":["danger","info","neutral","primary","primary-light","success","warning"],"description":"","default":"neutral"}
      },
      "slots": {
        "": "",
        "actions": "",
        "media": ""
      },
      "tag": "ki-empty-state",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-fab": {
      "description": "",
      "events": {
        "click": ""
      },
      "props": {
        "collapse-on-scroll": {"type":"boolean","description":"","default":false},
        "extended": {"type":"boolean","description":"","default":false},
        "href": {"type":"string","description":"","format":"url"},
        "icon-name": {"type":"string","description":""},
        "label": {"type":"string","description":"","required":true},
        "position": {"type":"enum","values":["fixed","static"],"description":"","default":"static"},
        "size": {"type":"enum","values":["lg","md","xl"],"description":"","default":"md"},
        "variant": {"type":"enum","values":["primary","secondary","surface"],"description":"","default":"secondary"}
      },
      "slots": {
        "": "",
        "icon": ""
      },
      "tag": "ki-fab",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-fab-menu": {
      "description": "",
      "events": {
        "ki-select": ""
      },
      "props": {
        "close-label": {"type":"string","description":"","default":"Close menu"},
        "icon-name": {"type":"string","description":"","default":"plus"},
        "label": {"type":"string","description":"","required":true},
        "open": {"type":"boolean","description":"","default":false},
        "position": {"type":"enum","values":["fixed","static"],"description":"","default":"static"},
        "scrim": {"type":"boolean","description":"","default":true},
        "variant": {"type":"enum","values":["primary","secondary","surface"],"description":"","default":"secondary"}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-fab-menu",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-fab-menu-item": {
      "description": "",
      "events": {
        "ki-select": ""
      },
      "props": {
        "href": {"type":"string","description":"","format":"url"},
        "icon-name": {"type":"string","description":""},
        "value": {"type":"string","description":""},
        "variant": {"type":"enum","values":["primary","secondary","surface"],"description":"","default":"secondary"}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-fab-menu-item",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-feature-icon": {
      "description": "",
      "events": {},
      "props": {
        "shape": {"type":"enum","values":["circle","square"],"description":"","default":"square"},
        "size": {"type":"enum","values":["lg","md","sm","xl","xs"],"description":"","default":"md"},
        "tone": {"type":"enum","values":["danger","info","neutral","primary","primary-light","success","warning"],"description":"","default":"neutral"}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-feature-icon",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-file-card": {
      "description": "",
      "activationEvent": "ki-file-action",
      "events": {
        "ki-file-action": ""
      },
      "props": {
        "action": {"type":"enum","values":["download","none","remove"],"description":"","default":"none"},
        "download-label": {"type":"string","description":"","default":"Download"},
        "error-label": {"type":"string","description":"","default":"Upload failed"},
        "locale": {"type":"string","description":""},
        "name": {"type":"string","description":"","default":"","required":true},
        "progress": {"type":"number","description":""},
        "remove-label": {"type":"string","description":"","default":"Remove"},
        "size": {"type":"number","description":""},
        "state": {"type":"enum","values":["error","ready","uploading"],"description":"","default":"ready"},
        "thumbnail": {"type":"string","description":"","format":"url"},
        "type": {"type":"string","description":"","default":""},
        "uploading-label": {"type":"string","description":"","default":"Uploading"}
      },
      "slots": {},
      "tag": "ki-file-card",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-file-tree": {
      "description": "",
      "events": {
        "ki-select": ""
      },
      "props": {
        "added-label": {"type":"string","description":"","default":"Added"},
        "added-marker-label": {"type":"string","description":"","default":"A"},
        "deleted-label": {"type":"string","description":"","default":"Deleted"},
        "deleted-marker-label": {"type":"string","description":"","default":"D"},
        "empty-label": {"type":"string","description":"","default":"No files"},
        "empty-preview-label": {"type":"string","description":"","default":"No preview available"},
        "files-json": {"type":"string","description":"","default":"[]","required":true},
        "label": {"type":"string","description":"","default":"Project files"},
        "modified-label": {"type":"string","description":"","default":"Modified"},
        "modified-marker-label": {"type":"string","description":"","default":"M"},
        "preview": {"type":"boolean","description":"","default":false},
        "preview-label": {"type":"string","description":"","default":"Preview"},
        "selected": {"type":"string","description":"","default":""}
      },
      "slots": {
        "preview": ""
      },
      "tag": "ki-file-tree",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-file-upload": {
      "description": "",
      "events": {
        "change": "",
        "input": "",
        "ki-file-cancel": "",
        "ki-file-remove": "",
        "ki-files-add": ""
      },
      "props": {
        "accept": {"type":"string","description":""},
        "browse-label": {"type":"string","description":"","default":"Browse files"},
        "cancel-label": {"type":"string","description":"","default":"Cancel upload of {file}"},
        "count-error": {"type":"string","description":"","default":"Too many files."},
        "custom-error": {"type":"string","description":""},
        "disabled": {"type":"boolean","description":"","default":false},
        "done-label": {"type":"string","description":"","default":"Uploaded"},
        "drop-label": {"type":"string","description":"","default":"Drop files here or"},
        "error-text": {"type":"string","description":""},
        "failed-label": {"type":"string","description":"","default":"Upload failed."},
        "help-text": {"type":"string","description":""},
        "label": {"type":"string","description":"","default":"Upload files"},
        "list-label": {"type":"string","description":"","default":"Files"},
        "max-files": {"type":"number","description":""},
        "max-size": {"type":"string","description":""},
        "multiple": {"type":"boolean","description":"","default":false},
        "name": {"type":"string","description":""},
        "queued-label": {"type":"string","description":"","default":"Queued"},
        "remove-label": {"type":"string","description":"","default":"Remove {file}"},
        "required": {"type":"boolean","description":"","default":false},
        "required-label": {"type":"string","description":"","default":"Required"},
        "required-message": {"type":"string","description":"","default":"Select a file."},
        "size-error": {"type":"string","description":"","default":"This file is too large."},
        "type-error": {"type":"string","description":"","default":"This file type is not allowed."},
        "uploading-label": {"type":"string","description":"","default":"Uploading {file}"}
      },
      "slots": {
        "help": ""
      },
      "tag": "ki-file-upload",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-filter-bar": {
      "actionDetails": {
        "ki-filter-change": {"value":{"type":"filter-state"}}
      },
      "description": "",
      "events": {
        "ki-filter-change": ""
      },
      "props": {
        "applied-label": {"type":"string","description":"","default":"Applied filters"},
        "clear-label": {"type":"string","description":"","default":"Clear all"},
        "filters": {"type":"string","description":""},
        "label": {"type":"string","description":"","default":"Filters"},
        "quick": {"type":"boolean","description":""},
        "remove-label": {"type":"string","description":"","default":"Remove {label}"},
        "results": {"type":"number","description":"","minimum":0},
        "results-label": {"type":"string","description":"","default":"{count} results"},
        "search-label": {"type":"string","description":"","default":"Search"},
        "time-range-label": {"type":"string","description":"","default":"Time range"},
        "time-ranges": {"type":"string","description":""},
        "value": {"type":"string","description":""}
      },
      "slots": {
        "actions": ""
      },
      "tag": "ki-filter-bar",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-form": {
      "description": "",
      "activationEvent": "ki-submit",
      "events": {
        "ki-submit": ""
      },
      "props": {
        "cancel-label": {"type":"string","description":"","default":"Cancel"},
        "cancelled-label": {"type":"string","description":"","default":"Request cancelled"},
        "choose-label": {"type":"string","description":"","default":"Choose"},
        "decline-label": {"type":"string","description":"","default":"Decline"},
        "declined-label": {"type":"string","description":"","default":"Request declined"},
        "errors-label": {"type":"string","description":"","default":"Check the following fields"},
        "field-grid": {"type":"boolean","description":"","default":false},
        "heading": {"type":"string","description":""},
        "integer-label": {"type":"string","description":"","default":"Enter a whole number."},
        "max-length-label": {"type":"string","description":"","default":"Enter no more than {limit} characters."},
        "message": {"type":"string","description":""},
        "min-length-label": {"type":"string","description":"","default":"Enter at least {limit} characters."},
        "reset-label": {"type":"string","description":"","default":"Reset"},
        "show-actions": {"type":"boolean","description":"","default":true},
        "submit-label": {"type":"string","description":"","default":"Submit"},
        "submitted-label": {"type":"string","description":"","default":"Form submitted"}
      },
      "slots": {
        "": "",
        "actions": ""
      },
      "tag": "ki-form",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-format-date": {
      "description": "",
      "events": {},
      "props": {
        "date": {"type":"string","description":""},
        "date-style": {"type":"enum","values":["full","long","medium","short"],"description":""},
        "lang": {"type":"string","description":""},
        "time-style": {"type":"enum","values":["full","long","medium","short"],"description":""},
        "time-zone": {"type":"string","description":""}
      },
      "slots": {},
      "tag": "ki-format-date",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-format-number": {
      "description": "",
      "events": {},
      "props": {
        "currency": {"type":"string","description":""},
        "format-style": {"type":"enum","values":["decimal","percent","unit"],"description":""},
        "maximum-fraction-digits": {"type":"number","description":"","minimum":0},
        "minimum-fraction-digits": {"type":"number","description":"","minimum":0},
        "notation": {"type":"enum","values":["compact"],"description":""},
        "unit": {"type":"string","description":""},
        "value": {"type":"number","description":""}
      },
      "slots": {},
      "tag": "ki-format-number",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-grid": {
      "description": "",
      "events": {},
      "props": {
        "columns": {"type":"number","description":"","minimum":1},
        "gap": {"type":"enum","values":["10xl","11xl","12xl","13xl","14xl","15xl","16xl","17xl","18xl","19xl","20xl","21xl","22xl","23xl","24xl","25xl","26xl","2xl","3xl","4xl","5xl","6xl","7xl","8xl","9xl","lg","md","sm","xl","xs","xxs","zero"],"description":"","default":"xl"},
        "min-column": {"type":"string","description":"","default":"15rem"}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-grid",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-icon": {
      "description": "",
      "events": {},
      "props": {
        "label": {"type":"string","description":""},
        "name": {"type":"string","description":"","required":true},
        "size": {"type":"enum","values":["inherit","lg","md","sm"],"description":"","default":"inherit"}
      },
      "slots": {},
      "tag": "ki-icon",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-icon-button": {
      "description": "",
      "events": {
        "ki-change": ""
      },
      "props": {
        "command": {"type":"enum","values":["close","request-close","show-modal"],"description":""},
        "commandfor": {"type":"string","description":""},
        "disabled": {"type":"boolean","description":"","default":false},
        "expanded": {"type":"boolean","description":""},
        "label": {"type":"string","description":"","required":true},
        "loading": {"type":"boolean","description":"","default":false},
        "loading-label": {"type":"string","description":"","default":"Loading"},
        "pressed": {"type":"boolean","description":""},
        "selected": {"type":"boolean","description":"","default":false},
        "size": {"type":"enum","values":["lg","md","sm","xl","xs"],"description":"","default":"md"},
        "toggle": {"type":"boolean","description":"","default":false},
        "tone": {"type":"enum","values":["danger","neutral","success"],"description":"","default":"neutral"},
        "variant": {"type":"enum","values":["ghost","outline","primary","quaternary","secondary"],"description":"","default":"secondary","deprecatedValues":["tertiary"]}
      },
      "slots": {
        "": "",
        "counter": "",
        "selected": ""
      },
      "tag": "ki-icon-button",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-image": {
      "description": "",
      "events": {
        "ki-error": ""
      },
      "props": {
        "alt": {"type":"string","description":""},
        "decorative": {"type":"boolean","description":"","default":false},
        "fallback-label": {"type":"string","description":"","default":"Image unavailable"},
        "fit": {"type":"enum","values":["contain","cover"],"description":"","default":"cover"},
        "lightbox": {"type":"string","description":"","format":"idref"},
        "lightbox-item": {"type":"string","description":"","format":"idref"},
        "loading": {"type":"enum","values":["eager","lazy"],"description":"","default":"lazy"},
        "open-image-label": {"type":"string","description":"","default":"Open image: {alt}"},
        "radius": {"type":"enum","values":["lg","md","none"],"description":"","default":"lg"},
        "ratio": {"type":"enum","values":["16:9","1:1","3:2","4:3","auto"],"description":"","default":"auto"},
        "src": {"type":"string","description":"","required":true,"format":"url"}
      },
      "slots": {
        "caption": ""
      },
      "tag": "ki-image",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-indicator": {
      "description": "",
      "events": {},
      "props": {
        "count": {"type":"number","description":"","minimum":0,"maximum":20},
        "current": {"type":"number","description":"","minimum":1,"maximum":20},
        "label": {"type":"string","description":"","required":true}
      },
      "slots": {},
      "tag": "ki-indicator",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-input": {
      "description": "",
      "events": {
        "change": ""
      },
      "props": {
        "ai-suggestion-text": {"type":"string","description":"","default":"Suggested by AI"},
        "appearance": {"type":"enum","values":["default","filled","outlined"],"description":"","default":"default"},
        "autocomplete": {"type":"string","description":""},
        "custom-error": {"type":"string","description":""},
        "disabled": {"type":"boolean","description":"","default":false},
        "error-text": {"type":"string","description":""},
        "help-text": {"type":"string","description":""},
        "label": {"type":"string","description":"","required":true},
        "label-hidden": {"type":"boolean","description":"","default":false},
        "label-hint": {"type":"string","description":""},
        "maxlength": {"type":"number","description":"","minimum":0,"maximum":2147483647},
        "minlength": {"type":"number","description":"","minimum":0,"maximum":2147483647},
        "name": {"type":"string","description":""},
        "placeholder": {"type":"string","description":""},
        "readonly": {"type":"boolean","description":"","default":false},
        "required": {"type":"boolean","description":"","default":false},
        "show-count": {"type":"boolean","description":"","default":false},
        "size": {"type":"enum","values":["lg","md","sm","xl","xs"],"description":"","default":"md"},
        "type": {"type":"enum","values":["email","password","search","tel","text","url"],"description":"","default":"text"},
        "value": {"type":"string","description":"","default":""}
      },
      "slots": {
        "action": "",
        "end": "",
        "start": ""
      },
      "tag": "ki-input",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-json-viewer": {
      "description": "",
      "events": {},
      "props": {
        "copied-label": {"type":"string","description":"","default":"Copied"},
        "copy-error-label": {"type":"string","description":"","default":"Couldn't copy"},
        "copy-label": {"type":"string","description":"","default":"Copy value"},
        "copy-path-label": {"type":"string","description":"","default":"Copy path"},
        "copyable": {"type":"boolean","description":"","default":true},
        "expand": {"type":"number","description":"","default":1},
        "invalid-label": {"type":"string","description":"","default":"No valid JSON"},
        "json": {"type":"string","description":"","required":true},
        "label": {"type":"string","description":"","default":"JSON"},
        "more-label": {"type":"string","description":"","default":"Show more"},
        "root-label": {"type":"string","description":"","default":"Root"}
      },
      "slots": {},
      "tag": "ki-json-viewer",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-kbd": {
      "description": "",
      "events": {},
      "props": {
        "alt-key-label": {"type":"string","description":"","default":"Alt"},
        "alt-label": {"type":"string","description":"","default":"Alt"},
        "combined": {"type":"boolean","description":"","default":false},
        "command-label": {"type":"string","description":"","default":"Command"},
        "control-key-label": {"type":"string","description":"","default":"Ctrl"},
        "control-label": {"type":"string","description":"","default":"Control"},
        "enter-label": {"type":"string","description":"","default":"Enter"},
        "escape-key-label": {"type":"string","description":"","default":"Esc"},
        "escape-label": {"type":"string","description":"","default":"Escape"},
        "keys": {"type":"string","description":"","default":"","required":true},
        "meta-label": {"type":"string","description":"","default":"Meta"},
        "option-label": {"type":"string","description":"","default":"Option"},
        "shift-key-label": {"type":"string","description":"","default":"Shift"},
        "shift-label": {"type":"string","description":"","default":"Shift"},
        "size": {"type":"enum","values":["md","sm"],"description":"","default":"md"}
      },
      "slots": {},
      "tag": "ki-kbd",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-lightbox": {
      "description": "",
      "events": {
        "ki-image-change": ""
      },
      "props": {
        "close-label": {"type":"string","description":"","default":"Close viewer"},
        "counter-label": {"type":"string","description":"","default":"{index} of {count}"},
        "download-label": {"type":"string","description":"","default":"Download image"},
        "index": {"type":"number","description":"","default":0,"minimum":0},
        "label": {"type":"string","description":"","default":"Image viewer"},
        "next-label": {"type":"string","description":"","default":"Next image"},
        "open": {"type":"boolean","description":"","default":false},
        "previous-label": {"type":"string","description":"","default":"Previous image"},
        "thumbnails-label": {"type":"string","description":"","default":"Gallery images"},
        "zoom-in-label": {"type":"string","description":"","default":"Zoom in"},
        "zoom-out-label": {"type":"string","description":"","default":"Zoom out"}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-lightbox",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-lightbox-item": {
      "description": "",
      "events": {},
      "props": {
        "alt": {"type":"string","description":"","default":"","required":true},
        "caption": {"type":"string","description":""},
        "src": {"type":"string","description":"","default":"","required":true,"format":"url"}
      },
      "slots": {},
      "tag": "ki-lightbox-item",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-link": {
      "description": "",
      "events": {},
      "props": {
        "download": {"type":"string","description":""},
        "external": {"type":"boolean","description":"","default":false},
        "external-label": {"type":"string","description":"","default":"(opens in a new tab)"},
        "href": {"type":"string","description":"","required":true,"format":"url"},
        "rel": {"type":"string","description":""},
        "target": {"type":"string","description":""},
        "underline": {"type":"enum","values":["always","hover"],"description":"","default":"always"},
        "variant": {"type":"enum","values":["neutral","primary"],"description":"","default":"primary"}
      },
      "slots": {
        "": "",
        "end": ""
      },
      "tag": "ki-link",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-list": {
      "description": "",
      "events": {
        "ki-change": ""
      },
      "props": {
        "label": {"type":"string","description":""},
        "name": {"type":"string","description":""},
        "required": {"type":"boolean","description":"","default":false},
        "selection": {"type":"enum","values":["multiple","none","single"],"description":"","default":"none"}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-list",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-list-item": {
      "description": "",
      "events": {},
      "props": {
        "disabled": {"type":"boolean","description":"","default":false},
        "href": {"type":"string","description":"","format":"url"},
        "selected": {"type":"boolean","description":"","default":false},
        "size": {"type":"enum","values":["lg","md","sm","xl"],"description":"","default":"md"},
        "value": {"type":"string","description":""}
      },
      "slots": {
        "": "",
        "end": "",
        "secondary": "",
        "start": ""
      },
      "tag": "ki-list-item",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-markdown": {
      "description": "",
      "events": {},
      "props": {
        "allow-images": {"type":"boolean","description":"","default":false},
        "heading-offset": {"type":"number","description":"","default":2,"minimum":0,"maximum":5},
        "src-text": {"type":"string","description":""},
        "streaming": {"type":"boolean","description":"","default":false}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-markdown",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-menu": {
      "description": "",
      "events": {
        "ki-select": ""
      },
      "props": {
        "anchor": {"type":"string","description":"","default":"","format":"idref"},
        "clear-label": {"type":"string","description":"","default":"Clear filter"},
        "filter-label": {"type":"string","description":"","default":""},
        "filter-results-label": {"type":"string","description":"","default":"Matching actions: {count}"},
        "label": {"type":"string","description":""},
        "open": {"type":"boolean","description":"","default":false},
        "placement": {"type":"enum","values":["bottom-end","bottom-start","top-end","top-start"],"description":"","default":"bottom-start"}
      },
      "slots": {
        "": "",
        "header": ""
      },
      "tag": "ki-menu",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-menu-group": {
      "description": "",
      "events": {},
      "props": {
        "label": {"type":"string","description":"","default":""}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-menu-group",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-menu-item": {
      "description": "",
      "events": {
        "ki-activate": ""
      },
      "props": {
        "checked": {"type":"boolean","description":"","default":false},
        "disabled": {"type":"boolean","description":"","default":false},
        "shortcut": {"type":"string","description":"","default":""},
        "tone": {"type":"enum","values":["danger","neutral"],"description":"","default":"neutral"},
        "type": {"type":"enum","values":["checkbox","item","radio"],"description":"","default":"item"},
        "value": {"type":"string","description":"","default":""}
      },
      "slots": {
        "": "",
        "start": ""
      },
      "tag": "ki-menu-item",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-message": {
      "description": "",
      "events": {
        "ki-branch-change": "",
        "ki-feedback": "",
        "ki-regenerate": ""
      },
      "props": {
        "actions-label": {"type":"string","description":""},
        "author": {"type":"string","description":""},
        "branch-count": {"type":"number","description":"","default":1},
        "branch-index": {"type":"number","description":"","default":1},
        "branch-status-label": {"type":"string","description":"","default":"Response {index} of {count}"},
        "feedback": {"type":"enum","values":["bad","good"],"description":""},
        "icon-name": {"type":"string","description":""},
        "message-role": {"type":"enum","values":["assistant","event","user"],"description":""},
        "next-branch-label": {"type":"string","description":"","default":"Next response"},
        "previous-branch-label": {"type":"string","description":"","default":"Previous response"},
        "streaming": {"type":"boolean","description":"","default":false}
      },
      "slots": {
        "": "",
        "actions": "",
        "avatar": ""
      },
      "tag": "ki-message",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-meter": {
      "description": "",
      "events": {},
      "props": {
        "bands": {"type":"string","description":"","default":""},
        "label": {"type":"string","description":"","required":true},
        "max": {"type":"number","description":"","default":100},
        "min": {"type":"number","description":"","default":0},
        "status": {"type":"string","description":""},
        "target": {"type":"number","description":""},
        "target-label": {"type":"string","description":"","default":"Target"},
        "thresholds": {"type":"string","structured":"meter-thresholds","description":""},
        "tone": {"type":"enum","values":["danger","primary","success","warning"],"description":"","default":"primary"},
        "unit": {"type":"string","description":"","default":""},
        "value": {"type":"number","description":"","default":0,"required":true},
        "variant": {"type":"enum","values":["bar","bullet","gauge"],"description":"","default":"bar"}
      },
      "slots": {},
      "tag": "ki-meter",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-mobile-nav": {
      "description": "",
      "events": {},
      "props": {
        "label": {"type":"string","description":"","default":"Main"},
        "variant": {"type":"enum","values":["fixed","floating"],"description":"","default":"fixed"}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-mobile-nav",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-mobile-nav-item": {
      "description": "",
      "events": {},
      "props": {
        "count": {"type":"number","description":""},
        "count-label": {"type":"string","description":"","default":"{count} new"},
        "current": {"type":"boolean","description":"","default":false},
        "href": {"type":"string","description":"","required":true,"format":"url"},
        "icon-name": {"type":"string","description":"","required":true}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-mobile-nav-item",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-note": {
      "description": "",
      "events": {},
      "props": {
        "icon": {"type":"boolean","description":"","default":true},
        "size": {"type":"enum","values":["md","sm"],"description":"","default":"md"},
        "tone": {"type":"enum","values":["danger","info","neutral","primary","success","warning"],"description":"","default":"neutral"}
      },
      "slots": {
        "": "",
        "icon": ""
      },
      "tag": "ki-note",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-notification": {
      "description": "",
      "events": {},
      "props": {
        "action-label": {"type":"string","description":"","default":""},
        "actor": {"type":"string","description":"","default":""},
        "group": {"type":"string","description":"","default":""},
        "heading": {"type":"string","description":"","default":"","required":true},
        "icon-name": {"type":"string","description":"","default":""},
        "mention": {"type":"boolean","description":"","default":false},
        "read": {"type":"boolean","description":"","default":false},
        "time": {"type":"string","description":"","default":""},
        "value": {"type":"string","description":"","default":"","required":true}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-notification",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-notification-center": {
      "actionDetails": {
        "ki-select": {"value":{"type":"string","maxLength":1024},"id":{"type":"string","maxLength":1024,"optional":true},"readIds":{"type":"string","maxLength":1024,"maxItems":100,"optional":true}}
      },
      "description": "",
      "activationEvent": "ki-select",
      "events": {
        "ki-select": ""
      },
      "props": {
        "all-label": {"type":"string","description":"","default":"All"},
        "empty-label": {"type":"string","description":"","default":"No notifications."},
        "filter": {"type":"enum","values":["all","mentions","unread"],"description":"","default":"all"},
        "filter-label": {"type":"string","description":"","default":"Show notifications"},
        "for": {"type":"string","description":"","format":"idref"},
        "heading": {"type":"string","description":"","default":"Notifications"},
        "mark-all-label": {"type":"string","description":"","default":"Mark all as read"},
        "marked-label": {"type":"string","description":"","default":"Notifications marked as read: {count}."},
        "mentions-label": {"type":"string","description":"","default":"Mentions"},
        "open": {"type":"boolean","description":"","default":false},
        "settings-label": {"type":"string","description":"","default":""},
        "trigger-label": {"type":"string","description":"","default":"{heading}, {count} unread"},
        "unread-filter-label": {"type":"string","description":"","default":"Unread · {count}"},
        "unread-label": {"type":"string","description":"","default":"{title}, unread"},
        "value": {"type":"string","description":"","default":""},
        "view-all-label": {"type":"string","description":"","default":""}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-notification-center",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-number-input": {
      "description": "",
      "events": {
        "change": ""
      },
      "props": {
        "custom-error": {"type":"string","description":""},
        "decrease-label": {"type":"string","description":"","default":"Decrease {label}"},
        "disabled": {"type":"boolean","description":"","default":false},
        "error-text": {"type":"string","description":""},
        "format": {"type":"string","description":""},
        "help-text": {"type":"string","description":""},
        "increase-label": {"type":"string","description":"","default":"Increase {label}"},
        "invalid-number-message": {"type":"string","description":"","default":"Enter a number."},
        "label": {"type":"string","description":"","required":true},
        "label-hidden": {"type":"boolean","description":"","default":false},
        "max": {"type":"number","description":""},
        "maximum-message": {"type":"string","description":"","default":"Value adjusted to the maximum of {value}."},
        "min": {"type":"number","description":""},
        "minimum-message": {"type":"string","description":"","default":"Value adjusted to the minimum of {value}."},
        "name": {"type":"string","description":""},
        "required": {"type":"boolean","description":"","default":false},
        "step": {"type":"number","description":"","default":1},
        "steppers": {"type":"boolean","description":"","default":false},
        "unit": {"type":"string","description":""},
        "value": {"type":"number","description":""}
      },
      "slots": {},
      "tag": "ki-number-input",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-option": {
      "description": "",
      "events": {},
      "props": {
        "description": {"type":"string","description":""},
        "disabled": {"type":"boolean","description":"","default":false},
        "value": {"type":"string","description":""}
      },
      "slots": {
        "": "",
        "end": "",
        "start": ""
      },
      "tag": "ki-option",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-page-header": {
      "description": "",
      "events": {},
      "props": {
        "description": {"type":"string","description":""},
        "heading": {"type":"string","description":"","default":"","required":true},
        "heading-level": {"type":"enum","values":["1","2","3"],"description":"","default":"1"}
      },
      "slots": {
        "actions": "",
        "breadcrumb": "",
        "meta": "",
        "tabs": ""
      },
      "tag": "ki-page-header",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-pagination": {
      "description": "",
      "activationEvent": "ki-page-change",
      "events": {
        "ki-load-more": "",
        "ki-page-change": ""
      },
      "props": {
        "boundaries": {"type":"number","description":"","default":1,"minimum":0,"maximum":10},
        "compact-label": {"type":"string","description":"","default":"Page {page} of {pages}"},
        "href-template": {"type":"string","description":"","format":"url"},
        "label": {"type":"string","description":"","default":"Pagination"},
        "load-more-label": {"type":"string","description":"","default":"Load more"},
        "next-label": {"type":"string","description":"","default":"Next page"},
        "page": {"type":"number","description":"","default":1,"minimum":1},
        "page-label": {"type":"string","description":"","default":"Page {page}"},
        "pages": {"type":"number","description":"","minimum":0},
        "previous-label": {"type":"string","description":"","default":"Previous page"},
        "shown": {"type":"number","description":"","minimum":0},
        "siblings": {"type":"number","description":"","default":1,"minimum":0,"maximum":10},
        "status-label": {"type":"string","description":"","default":"Showing {shown} of {total} results"},
        "total": {"type":"number","description":"","minimum":0},
        "variant": {"type":"enum","values":["compact","load-more","pages"],"description":"","default":"pages"}
      },
      "slots": {
        "": "",
        "next": "",
        "previous": ""
      },
      "tag": "ki-pagination",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-plan": {
      "description": "",
      "events": {
        "ki-plan-approve": "",
        "ki-plan-edit": "",
        "ki-plan-reject": ""
      },
      "props": {
        "approval-label": {"type":"string","description":"","default":"Needs approval"},
        "approve-label": {"type":"string","description":"","default":"Approve {plan}"},
        "count-label": {"type":"string","description":"","default":"{done} of {total} done"},
        "edit-label": {"type":"string","description":"","default":"Edit {plan}"},
        "heading": {"type":"string","description":"","default":"Plan"},
        "progress-label": {"type":"string","description":"","default":"Plan progress"},
        "reject-label": {"type":"string","description":"","default":"Reject {plan}"},
        "running-label": {"type":"string","description":"","default":"Running: {step} ({number}/{total})"},
        "state": {"type":"enum","values":["done","proposed","running"],"description":"","default":"running"},
        "steps": {"type":"string","description":""},
        "updates-label": {"type":"string","description":"","default":"Plan updates"}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-plan",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-plan-step": {
      "description": "",
      "events": {},
      "props": {
        "detail": {"type":"string","description":""},
        "done-label": {"type":"string","description":"","default":"Done"},
        "failed-label": {"type":"string","description":"","default":"Failed"},
        "pending-label": {"type":"string","description":"","default":"To do"},
        "running-label": {"type":"string","description":"","default":"Running"},
        "skipped-label": {"type":"string","description":"","default":"Skipped"},
        "state": {"type":"enum","values":["done","failed","pending","running","skipped","todo"],"description":"","default":"pending"},
        "text": {"type":"string","description":"","required":true}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-plan-step",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-popover": {
      "description": "",
      "events": {
        "ki-close": "",
        "ki-open": ""
      },
      "props": {
        "appearance": {"type":"enum","values":["default","rich"],"description":"","default":"default"},
        "arrow": {"type":"boolean","description":"","default":true},
        "for": {"type":"string","description":"","format":"idref"},
        "kind": {"type":"enum","values":["dialog","toggletip"],"description":"","default":"dialog"},
        "label": {"type":"string","description":"","default":"Popover"},
        "open": {"type":"boolean","description":"","default":false},
        "placement": {"type":"enum","values":["bottom","bottom-end","bottom-start","end","end-end","end-start","start","start-end","start-start","top","top-end","top-start"],"description":"","default":"bottom-start"}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-popover",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-progress": {
      "description": "",
      "events": {},
      "props": {
        "indeterminate": {"type":"boolean","description":"","default":false},
        "label": {"type":"string","description":"","required":true},
        "max": {"type":"number","description":"","default":100},
        "shape": {"type":"enum","values":["circular","linear"],"description":"","default":"linear"},
        "value": {"type":"number","description":"","default":0}
      },
      "slots": {},
      "tag": "ki-progress",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-prompt-input": {
      "description": "",
      "events": {
        "ki-stop": "",
        "ki-submit": ""
      },
      "props": {
        "accept": {"type":"string","description":"","default":""},
        "attach-label": {"type":"string","description":"","default":"Attach files"},
        "attachments-label": {"type":"string","description":"","default":"Attachments"},
        "busy-layout": {"type":"enum","values":["bar","field"],"description":"","default":"field"},
        "busy-message": {"type":"string","description":"","default":"Thinking…"},
        "command-label": {"type":"string","description":"","default":"Command"},
        "disabled": {"type":"boolean","description":"","default":false},
        "file-count-message": {"type":"string","description":"","default":"{name} exceeds the maximum number of attachments."},
        "file-size-message": {"type":"string","description":"","default":"{name} exceeds the file size limit."},
        "file-type-message": {"type":"string","description":"","default":"{name} has an unsupported file type."},
        "label": {"type":"string","description":"","required":true},
        "max-files": {"type":"number","description":""},
        "max-size": {"type":"number","description":""},
        "mention-added-label": {"type":"string","description":"","default":"Inserted {label}"},
        "mention-keys-label": {"type":"string","description":"","default":"↑ ↓ to navigate · Enter to insert · Esc to close"},
        "mention-label": {"type":"string","description":"","default":"Mention"},
        "mention-removed-label": {"type":"string","description":"","default":"Removed {label}"},
        "mention-results-label": {"type":"string","description":"","default":"{list} suggestions available"},
        "name": {"type":"string","description":""},
        "placeholder": {"type":"string","description":""},
        "remove-label": {"type":"string","description":"","default":"Remove"},
        "send-label": {"type":"string","description":"","default":"Send"},
        "status": {"type":"enum","values":["idle","streaming","submitted"],"description":"","default":"idle"},
        "stop-label": {"type":"string","description":"","default":"Stop generating"},
        "submit-on": {"type":"enum","values":["enter","mod-enter"],"description":"","default":"enter"},
        "triggers": {"type":"string","description":""},
        "value": {"type":"string","description":"","default":""},
        "writing-message": {"type":"string","description":"","default":"Writing…"}
      },
      "slots": {
        "attachments": "",
        "tools": "",
        "top": ""
      },
      "tag": "ki-prompt-input",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-qr": {
      "description": "",
      "events": {},
      "props": {
        "label": {"type":"string","description":""},
        "value": {"type":"string","description":""}
      },
      "slots": {},
      "tag": "ki-qr",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-radio": {
      "description": "",
      "events": {},
      "props": {
        "disabled": {"type":"boolean","description":"","default":false},
        "value": {"type":"string","description":"","default":"on"}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-radio",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-radio-group": {
      "description": "",
      "events": {
        "change": ""
      },
      "props": {
        "custom-error": {"type":"string","description":""},
        "disabled": {"type":"boolean","description":"","default":false},
        "error-text": {"type":"string","description":""},
        "help-text": {"type":"string","description":""},
        "label": {"type":"string","description":"","required":true},
        "label-hidden": {"type":"boolean","description":"","default":false},
        "label-hint": {"type":"string","description":""},
        "name": {"type":"string","description":""},
        "required": {"type":"boolean","description":"","default":false},
        "size": {"type":"enum","values":["md","sm"],"description":"","default":"md"},
        "value": {"type":"string","description":"","default":""}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-radio-group",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-rating": {
      "description": "",
      "events": {
        "ki-change": ""
      },
      "props": {
        "disabled": {"type":"boolean","description":"","default":false},
        "icon-name": {"type":"string","description":"","default":"star"},
        "label": {"type":"string","description":"","required":true},
        "max": {"type":"number","description":"","default":5,"minimum":1,"maximum":10},
        "name": {"type":"string","description":""},
        "option-label": {"type":"string","description":"","default":"{value} stars"},
        "option-singular-label": {"type":"string","description":"","default":"{value} star"},
        "precision": {"type":"number","description":"","default":1},
        "rated-label": {"type":"string","description":"","default":"Rated {value} out of {max}"},
        "readonly": {"type":"boolean","description":"","default":false},
        "required": {"type":"boolean","description":"","default":false},
        "required-message": {"type":"string","description":"","default":"Select a rating."},
        "score-label": {"type":"string","description":"","default":"{value} of {max}"},
        "tone": {"type":"enum","values":["neutral","primary"],"description":"","default":"neutral"},
        "value": {"type":"number","description":"","default":0,"minimum":0,"maximum":10}
      },
      "slots": {},
      "tag": "ki-rating",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-reasoning": {
      "description": "",
      "events": {
        "ki-toggle": ""
      },
      "props": {
        "done-label": {"type":"string","description":"","default":"Thought"},
        "duration": {"type":"number","description":""},
        "duration-label": {"type":"string","description":"","default":"Thought for {seconds} seconds"},
        "open": {"type":"boolean","description":"","default":false},
        "singular-duration-label": {"type":"string","description":"","default":"Thought for {seconds} second"},
        "status": {"type":"enum","values":["done","thinking"],"description":"","default":"thinking"},
        "thinking-label": {"type":"string","description":"","default":"Thinking…"}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-reasoning",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-relative-time": {
      "description": "",
      "events": {},
      "props": {
        "date": {"type":"string","description":""},
        "numeric": {"type":"enum","values":["always","auto"],"description":"","default":"auto"},
        "sync": {"type":"boolean","description":"","default":false},
        "threshold": {"type":"number","description":"","minimum":0}
      },
      "slots": {},
      "tag": "ki-relative-time",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-rich-text-editor": {
      "description": "",
      "events": {
        "change": "",
        "input": ""
      },
      "props": {
        "apply-link-label": {"type":"string","description":"","default":"Apply link"},
        "bold-label": {"type":"string","description":"","default":"Bold"},
        "bullet-list-label": {"type":"string","description":"","default":"Bulleted list"},
        "cancel-link-label": {"type":"string","description":"","default":"Cancel"},
        "code-label": {"type":"string","description":"","default":"Inline code"},
        "disabled": {"type":"boolean","description":"","default":false},
        "error-text": {"type":"string","description":""},
        "format": {"type":"enum","values":["html","markdown"],"description":"","default":"html"},
        "heading-label": {"type":"string","description":"","default":"Heading {level}"},
        "help-text": {"type":"string","description":""},
        "html-label": {"type":"string","description":"","default":"Value: HTML"},
        "italic-label": {"type":"string","description":"","default":"Italic"},
        "label": {"type":"string","description":"","required":true},
        "link-error-label": {"type":"string","description":"","default":"Enter an allowed link address."},
        "link-label": {"type":"string","description":"","default":"Link"},
        "link-url-label": {"type":"string","description":"","default":"Link address"},
        "markdown-label": {"type":"string","description":"","default":"Value: Markdown"},
        "maxlength": {"type":"number","description":"","minimum":0,"maximum":2147483647},
        "maxlength-label": {"type":"string","description":"","default":"Shorten the text to fit the character limit."},
        "name": {"type":"string","description":""},
        "ordered-list-label": {"type":"string","description":"","default":"Numbered list"},
        "paragraph-label": {"type":"string","description":"","default":"Paragraph"},
        "placeholder": {"type":"string","description":""},
        "quote-label": {"type":"string","description":"","default":"Quote"},
        "readonly": {"type":"boolean","description":"","default":false},
        "redo-label": {"type":"string","description":"","default":"Redo"},
        "remove-link-label": {"type":"string","description":"","default":"Remove link"},
        "required": {"type":"boolean","description":"","default":false},
        "required-label": {"type":"string","description":"","default":"Enter text."},
        "toolbar": {"type":"string","description":"","default":"bold italic | p h2 ul ol blockquote | link code | undo redo"},
        "toolbar-label": {"type":"string","description":"","default":"Formatting"},
        "undo-label": {"type":"string","description":"","default":"Undo"},
        "value": {"type":"string","description":"","default":""},
        "word-count-label": {"type":"string","description":"","default":"{count} words"},
        "word-count-singular-label": {"type":"string","description":"","default":"{count} word"}
      },
      "slots": {},
      "tag": "ki-rich-text-editor",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-scroller": {
      "description": "",
      "events": {},
      "props": {
        "label": {"type":"string","description":"","required":true},
        "orientation": {"type":"enum","values":["horizontal","vertical"],"description":"","default":"vertical"}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-scroller",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-search": {
      "description": "",
      "events": {
        "ki-clear": "",
        "ki-input": "",
        "ki-remove-recent": "",
        "ki-search": ""
      },
      "props": {
        "back-label": {"type":"string","description":"","default":"Back"},
        "clear-label": {"type":"string","description":"","default":"Clear search"},
        "highlight": {"type":"boolean","description":"","default":true},
        "label": {"type":"string","description":"","default":"Search"},
        "loading": {"type":"boolean","description":"","default":false},
        "loading-label": {"type":"string","description":"","default":"Loading suggestions"},
        "mode": {"type":"enum","values":["auto","docked","fullscreen"],"description":"","default":"auto"},
        "name": {"type":"string","description":""},
        "open": {"type":"boolean","description":"","default":false},
        "placeholder": {"type":"string","description":"","default":""},
        "recent-label": {"type":"string","description":"","default":"Recent searches"},
        "remove-recent-label": {"type":"string","description":"","default":"Remove {value}"},
        "suggestion-count-plural": {"type":"string","description":"","default":"{count} suggestions"},
        "suggestion-count-singular": {"type":"string","description":"","default":"1 suggestion"},
        "suggestions-label": {"type":"string","description":"","default":"Suggestions"},
        "value": {"type":"string","description":"","default":""}
      },
      "slots": {
        "": "",
        "leading": "",
        "results": "",
        "trailing": ""
      },
      "tag": "ki-search",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-search-suggestion": {
      "description": "",
      "events": {},
      "props": {
        "description": {"type":"string","description":""},
        "recent": {"type":"boolean","description":"","default":false},
        "value": {"type":"string","description":""}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-search-suggestion",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-segment": {
      "description": "",
      "events": {},
      "props": {
        "aria-label": {"type":"string","description":""},
        "disabled": {"type":"boolean","description":"","default":false},
        "value": {"type":"string","description":"","required":true}
      },
      "slots": {
        "": "",
        "start": ""
      },
      "tag": "ki-segment",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-segmented-control": {
      "description": "",
      "events": {
        "ki-change": ""
      },
      "props": {
        "full-width": {"type":"boolean","description":"","default":false},
        "label": {"type":"string","description":"","required":true},
        "size": {"type":"enum","values":["md","sm","xs"],"description":"","default":"md"},
        "value": {"type":"string","description":"","default":""}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-segmented-control",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-select": {
      "description": "",
      "events": {
        "change": ""
      },
      "props": {
        "custom-error": {"type":"string","description":""},
        "disabled": {"type":"boolean","description":"","default":false},
        "error-text": {"type":"string","description":""},
        "help-text": {"type":"string","description":""},
        "label": {"type":"string","description":"","required":true},
        "label-hidden": {"type":"boolean","description":"","default":false},
        "label-hint": {"type":"string","description":""},
        "name": {"type":"string","description":""},
        "placeholder": {"type":"string","description":"","default":""},
        "required": {"type":"boolean","description":"","default":false},
        "size": {"type":"enum","values":["lg","md","sm","xl","xs"],"description":"","default":"md"},
        "value": {"type":"string","description":"","default":""}
      },
      "slots": {
        "": "",
        "footer": ""
      },
      "tag": "ki-select",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-show-more": {
      "description": "",
      "events": {
        "ki-toggle": ""
      },
      "props": {
        "all-lines-label": {"type":"string","description":"","default":"Show all {count} lines"},
        "code-preview-label": {"type":"string","description":"","default":"Code preview"},
        "less-label": {"type":"string","description":"","default":"Show less"},
        "lines": {"type":"number","description":""},
        "more-label": {"type":"string","description":"","default":"Show more"},
        "open": {"type":"boolean","description":"","default":false},
        "variant": {"type":"enum","values":["code","text"],"description":"","default":"text"}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-show-more",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-sidebar": {
      "description": "",
      "events": {
        "ki-sidebar-change": ""
      },
      "props": {
        "collapse-label": {"type":"string","description":"","default":"Collapse sidebar"},
        "collapsed": {"type":"boolean","description":"","default":false},
        "collapsible": {"type":"boolean","description":"","default":false},
        "expand-label": {"type":"string","description":"","default":"Expand sidebar"},
        "label": {"type":"string","description":"","default":"Main"}
      },
      "slots": {
        "": "",
        "brand": "",
        "footer": ""
      },
      "tag": "ki-sidebar",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-sidebar-group": {
      "description": "",
      "events": {},
      "props": {
        "label": {"type":"string","description":"","required":true}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-sidebar-group",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-sidebar-item": {
      "description": "",
      "events": {},
      "props": {
        "count": {"type":"number","description":""},
        "count-label": {"type":"string","description":"","default":"{label}, {count} new"},
        "current": {"type":"boolean","description":"","default":false},
        "href": {"type":"string","description":"","format":"url"},
        "icon-name": {"type":"string","description":""}
      },
      "slots": {
        "": "",
        "start": ""
      },
      "tag": "ki-sidebar-item",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-skeleton": {
      "description": "",
      "events": {},
      "props": {
        "animated": {"type":"boolean","description":"","default":true},
        "block-size": {"type":"string","description":""},
        "inline-size": {"type":"string","description":""},
        "lines": {"type":"number","description":"","default":1,"minimum":1,"maximum":20},
        "shape": {"type":"enum","values":["circle","rect","text"],"description":"","default":"text"},
        "size": {"type":"string","description":""}
      },
      "slots": {},
      "tag": "ki-skeleton",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-slider": {
      "description": "",
      "events": {
        "change": ""
      },
      "props": {
        "centered": {"type":"boolean","description":"","default":false},
        "currency": {"type":"string","description":"","default":"EUR"},
        "disabled": {"type":"boolean","description":"","default":false},
        "format": {"type":"enum","values":["currency","number","percent"],"description":"","default":"number"},
        "help-text": {"type":"string","description":""},
        "label": {"type":"string","description":"","default":"Slider"},
        "marks": {"type":"number","description":"","default":0,"minimum":0,"maximum":100},
        "max": {"type":"number","description":"","default":100},
        "maximum-label": {"type":"string","description":"","default":"maximum"},
        "min": {"type":"number","description":"","default":0},
        "minimum-label": {"type":"string","description":"","default":"minimum"},
        "name": {"type":"string","description":""},
        "orientation": {"type":"enum","values":["horizontal","vertical"],"description":"","default":"horizontal"},
        "range": {"type":"boolean","description":"","default":false},
        "step": {"type":"number","description":"","default":1},
        "value": {"type":"number-or-string","description":""}
      },
      "slots": {},
      "tag": "ki-slider",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-source": {
      "description": "",
      "events": {},
      "props": {
        "href": {"type":"string","description":"","format":"url"},
        "snippet": {"type":"string","description":""},
        "source-id": {"type":"string","description":""},
        "title": {"type":"string","description":"","required":true}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-source",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-sources": {
      "description": "",
      "events": {},
      "props": {
        "open": {"type":"boolean","description":"","default":false},
        "source-count-label": {"type":"string","description":"","default":"{count} source"},
        "sources-count-label": {"type":"string","description":"","default":"{count} sources"}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-sources",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-sparkline": {
      "description": "",
      "events": {},
      "props": {
        "area": {"type":"boolean","description":"","default":false},
        "description": {"type":"string","description":"","required":true},
        "heading": {"type":"string","description":"","required":true},
        "height": {"type":"number","description":"","default":28,"minimum":1},
        "label": {"type":"string","description":""},
        "tone": {"type":"enum","values":["neutral","primary"],"description":"","default":"primary"},
        "type": {"type":"enum","values":["bar","line"],"description":"","default":"line"},
        "values": {"type":"string","structured":"sparkline-values","description":"","required":true},
        "width": {"type":"number","description":"","minimum":1}
      },
      "slots": {},
      "tag": "ki-sparkline",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-spinner": {
      "description": "",
      "events": {},
      "props": {
        "label": {"type":"string","description":"","required":true},
        "show-label": {"type":"boolean","description":"","default":false},
        "size": {"type":"enum","values":["lg","md","sm"],"description":"","default":"md"},
        "variant": {"type":"enum","values":["dots","ring"],"description":"","default":"ring"}
      },
      "slots": {},
      "tag": "ki-spinner",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-split-panel": {
      "description": "",
      "events": {
        "ki-resize": ""
      },
      "props": {
        "collapse-end-label": {"type":"string","description":"","default":"Collapse end pane"},
        "collapse-start-label": {"type":"string","description":"","default":"Collapse start pane"},
        "collapsed": {"type":"boolean","description":"","default":false},
        "end-collapsed": {"type":"boolean","description":"","default":false},
        "handle-label": {"type":"string","description":"","default":"Resize panels"},
        "max": {"type":"number","description":"","default":80},
        "maximum-label": {"type":"string","description":"","default":"Maximum"},
        "menu-label": {"type":"string","description":"","default":"Resize options"},
        "min": {"type":"number","description":"","default":20},
        "minimum-label": {"type":"string","description":"","default":"Minimum"},
        "orientation": {"type":"enum","values":["horizontal","vertical"],"description":"","default":"horizontal"},
        "position": {"type":"number","description":"","default":40},
        "position-25-label": {"type":"string","description":"","default":"25%"},
        "position-50-label": {"type":"string","description":"","default":"50%"},
        "position-75-label": {"type":"string","description":"","default":"75%"},
        "restore-end-label": {"type":"string","description":"","default":"Restore end pane"},
        "restore-start-label": {"type":"string","description":"","default":"Restore start pane"}
      },
      "slots": {
        "": "",
        "end": "",
        "start": ""
      },
      "tag": "ki-split-panel",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-stack": {
      "description": "",
      "events": {},
      "props": {
        "align": {"type":"enum","values":["baseline","center","end","start","stretch"],"description":"","default":"stretch"},
        "direction": {"type":"enum","values":["column","row"],"description":"","default":"column"},
        "gap": {"type":"enum","values":["10xl","11xl","12xl","13xl","14xl","15xl","16xl","17xl","18xl","19xl","20xl","21xl","22xl","23xl","24xl","25xl","26xl","2xl","3xl","4xl","5xl","6xl","7xl","8xl","9xl","lg","md","sm","xl","xs","xxs","zero"],"description":"","default":"md"},
        "justify": {"type":"enum","values":["between","center","end","start"],"description":"","default":"start"},
        "wrap": {"type":"boolean","description":"","default":false}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-stack",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-stack-trace": {
      "description": "",
      "events": {},
      "props": {
        "copied-label": {"type":"string","description":"","default":"Copied"},
        "copy-error-label": {"type":"string","description":"","default":"Could not copy the stack trace"},
        "copy-label": {"type":"string","description":"","default":"Copy stack trace"},
        "hide-internal-label": {"type":"string","description":"","default":"Hide internal frames"},
        "label": {"type":"string","description":"","default":"Stack trace"},
        "show-internal-label": {"type":"string","description":"","default":"Show {count} internal frames"},
        "trace": {"type":"string","description":"","default":"","required":true}
      },
      "slots": {},
      "tag": "ki-stack-trace",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-stat": {
      "description": "",
      "events": {},
      "props": {
        "delta": {"type":"number-or-string","description":""},
        "delta-label": {"type":"string","description":""},
        "direction": {"type":"enum","values":["higher-is-better","lower-is-better","neutral"],"description":"","default":"higher-is-better"},
        "down-label": {"type":"string","description":"","default":"down"},
        "label": {"type":"string","description":"","required":true},
        "unit": {"type":"string","description":""},
        "up-label": {"type":"string","description":"","default":"up"},
        "value": {"type":"number-or-string","description":"","required":true}
      },
      "slots": {
        "chart": ""
      },
      "tag": "ki-stat",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-status": {
      "description": "",
      "events": {},
      "props": {
        "label": {"type":"string","description":""},
        "ring": {"type":"boolean","description":"","default":false},
        "tone": {"type":"enum","values":["danger","info","neutral","success","warning"],"description":"","default":"neutral"}
      },
      "slots": {},
      "tag": "ki-status",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-step": {
      "description": "",
      "events": {},
      "props": {
        "description": {"type":"string","description":""},
        "href": {"type":"string","description":"","format":"url"},
        "state": {"type":"enum","values":["current","done","error","upcoming"],"description":"","default":"upcoming"}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-step",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-stepper": {
      "description": "",
      "events": {},
      "props": {
        "count-label": {"type":"string","description":"","default":"Steps ({total})"},
        "current-label": {"type":"string","description":"","default":"Current"},
        "done-label": {"type":"string","description":"","default":"Completed"},
        "error-label": {"type":"string","description":"","default":"Error"},
        "label": {"type":"string","description":"","required":true},
        "orientation": {"type":"enum","values":["horizontal","vertical"],"description":"","default":"horizontal"},
        "summary-label": {"type":"string","description":"","default":"Step {current} of {total}"},
        "upcoming-label": {"type":"string","description":"","default":"Not started"}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-stepper",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-suggestion": {
      "description": "",
      "events": {},
      "props": {
        "description": {"type":"string","description":""}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-suggestion",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-suggestions": {
      "description": "",
      "events": {
        "ki-select": ""
      },
      "props": {
        "label": {"type":"string","description":"","required":true},
        "mode": {"type":"enum","values":["fill","send"],"description":"","default":"send"},
        "variant": {"type":"enum","values":["cards","chips"],"description":"","default":"chips"}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-suggestions",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-switch": {
      "description": "",
      "events": {
        "change": ""
      },
      "props": {
        "checked": {"type":"boolean","description":"","default":false},
        "custom-error": {"type":"string","description":""},
        "disabled": {"type":"boolean","description":"","default":false},
        "help-text": {"type":"string","description":""},
        "name": {"type":"string","description":""},
        "size": {"type":"enum","values":["lg","md","sm","xl"],"description":"","default":"md"},
        "value": {"type":"string","description":""}
      },
      "slots": {
        "": "",
        "end": ""
      },
      "tag": "ki-switch",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-tab": {
      "description": "",
      "events": {},
      "props": {
        "disabled": {"type":"boolean","description":"","default":false},
        "selected": {"type":"boolean","description":"","default":false},
        "value": {"type":"string","description":"","default":""}
      },
      "slots": {
        "": "",
        "end": "",
        "icon": "",
        "start": ""
      },
      "tag": "ki-tab",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-tab-panel": {
      "description": "",
      "events": {},
      "props": {
        "value": {"type":"string","description":"","default":""}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-tab-panel",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-table": {
      "description": "",
      "events": {
        "ki-selection-change": "",
        "ki-sort": ""
      },
      "props": {
        "density": {"type":"enum","values":["compact","default"],"description":"","default":"default"},
        "loading": {"type":"boolean","description":"","default":false},
        "row-selection-label": {"type":"string","description":"","default":"Select {row}"},
        "select-all-label": {"type":"string","description":"","default":"Select all rows"},
        "selectable": {"type":"boolean","description":"","default":false},
        "sticky-header": {"type":"boolean","description":"","default":false}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-table",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-tabs": {
      "description": "",
      "events": {
        "ki-change": ""
      },
      "props": {
        "icon-layout": {"type":"enum","values":["inline","stacked"],"description":""},
        "label": {"type":"string","description":""},
        "size": {"type":"enum","values":["lg","md","sm","xl","xs"],"description":"","default":"md"},
        "value": {"type":"string","description":"","default":""},
        "variant": {"type":"enum","values":["primary","secondary"],"description":"","default":"primary"}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-tabs",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-terminal": {
      "description": "",
      "events": {},
      "props": {
        "command": {"type":"string","description":"","default":"","required":true},
        "copied-label": {"type":"string","description":"","default":"Copied"},
        "copy-error-label": {"type":"string","description":"","default":"Couldn't copy"},
        "copy-label": {"type":"string","description":"","default":"Copy command"},
        "duration": {"type":"number","description":""},
        "error-label": {"type":"string","description":"","default":"Failed"},
        "exit-code": {"type":"number","description":""},
        "exit-label": {"type":"string","description":"","default":"Exit"},
        "label": {"type":"string","description":"","default":"Terminal"},
        "output": {"type":"string","description":"","default":""},
        "output-label": {"type":"string","description":"","default":"Output"},
        "running-label": {"type":"string","description":"","default":"Running"},
        "seconds-label": {"type":"string","description":"","default":"s"},
        "status": {"type":"enum","values":["error","running","success"],"description":"","default":"running"},
        "success-label": {"type":"string","description":"","default":"Succeeded"}
      },
      "slots": {},
      "tag": "ki-terminal",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-test-results": {
      "description": "",
      "activationEvent": "ki-rerun-failed",
      "events": {
        "ki-rerun-failed": ""
      },
      "props": {
        "all-label": {"type":"string","description":"","default":"All"},
        "duration-label": {"type":"string","description":"","default":"{ms} ms"},
        "empty-label": {"type":"string","description":"","default":"No matching tests"},
        "expected-label": {"type":"string","description":"","default":"Expected"},
        "failed-filter-label": {"type":"string","description":"","default":"Failed"},
        "failed-label": {"type":"string","description":"","default":"failed"},
        "filters-label": {"type":"string","description":"","default":"Filter test results"},
        "heading": {"type":"string","description":"","default":"Test run"},
        "passed-filter-label": {"type":"string","description":"","default":"Passed"},
        "passed-label": {"type":"string","description":"","default":"passed"},
        "received-label": {"type":"string","description":"","default":"Received"},
        "rerun-label": {"type":"string","description":"","default":"Re-run failed"},
        "runner": {"type":"string","description":""},
        "skipped-filter-label": {"type":"string","description":"","default":"Skipped"},
        "skipped-label": {"type":"string","description":"","default":"skipped"},
        "suites": {"type":"string","description":"","default":"[]","required":true},
        "summary": {"type":"string","description":""},
        "summary-label": {"type":"string","description":"","default":"Summary"}
      },
      "slots": {},
      "tag": "ki-test-results",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-textarea": {
      "description": "",
      "events": {
        "change": ""
      },
      "props": {
        "appearance": {"type":"enum","values":["default","filled","outlined"],"description":"","default":"default"},
        "autocomplete": {"type":"string","description":""},
        "custom-error": {"type":"string","description":""},
        "disabled": {"type":"boolean","description":"","default":false},
        "error-text": {"type":"string","description":""},
        "help-text": {"type":"string","description":""},
        "label": {"type":"string","description":"","required":true},
        "label-hidden": {"type":"boolean","description":"","default":false},
        "label-hint": {"type":"string","description":""},
        "maxlength": {"type":"number","description":"","minimum":0,"maximum":2147483647},
        "maxlength-error-text": {"type":"string","description":"","default":"Shorten the text to fit the character limit."},
        "maxlength-mode": {"type":"enum","values":["hard","soft"],"description":"","default":"soft"},
        "minlength": {"type":"number","description":"","minimum":0,"maximum":2147483647},
        "name": {"type":"string","description":""},
        "placeholder": {"type":"string","description":""},
        "readonly": {"type":"boolean","description":"","default":false},
        "required": {"type":"boolean","description":"","default":false},
        "rows": {"type":"number","description":"","default":2},
        "show-count": {"type":"boolean","description":"","default":false},
        "size": {"type":"enum","values":["lg","md","sm","xl","xs"],"description":"","default":"md"},
        "value": {"type":"string","description":"","default":""}
      },
      "slots": {},
      "tag": "ki-textarea",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-time-input": {
      "description": "",
      "events": {
        "change": "",
        "ki-change": ""
      },
      "props": {
        "custom-error": {"type":"string","description":""},
        "disabled": {"type":"boolean","description":"","default":false},
        "error-text": {"type":"string","description":""},
        "help-text": {"type":"string","description":""},
        "invalid-time-text": {"type":"string","description":"","default":"Enter a valid time within the allowed range."},
        "label": {"type":"string","description":"","required":true},
        "label-hidden": {"type":"boolean","description":"","default":false},
        "list-label": {"type":"string","description":"","default":"Suggested times"},
        "max": {"type":"string","description":""},
        "min": {"type":"string","description":""},
        "name": {"type":"string","description":""},
        "picker-label": {"type":"string","description":"","default":"Choose time"},
        "required": {"type":"boolean","description":"","default":false},
        "step": {"type":"number","description":"","default":30},
        "time-zone": {"type":"string","description":""},
        "value": {"type":"string","description":"","default":""}
      },
      "slots": {
        "start": ""
      },
      "tag": "ki-time-input",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-time-slot-picker": {
      "description": "",
      "activationEvent": "ki-confirm",
      "events": {
        "ki-confirm": ""
      },
      "props": {
        "confirm-label": {"type":"string","description":"","default":"Confirm"},
        "day-label": {"type":"string","description":"","default":"Day"},
        "disabled": {"type":"boolean","description":"","default":false},
        "duration": {"type":"number","description":"","default":30,"minimum":1},
        "empty-label": {"type":"string","description":"","default":"No available times"},
        "invalid-label": {"type":"string","description":"","default":"Choose an available time."},
        "label": {"type":"string","description":"","default":"Choose a time","required":true},
        "locale": {"type":"string","description":""},
        "name": {"type":"string","description":""},
        "required": {"type":"boolean","description":"","default":false},
        "slots-json": {"type":"string","description":"","required":true},
        "slots-label": {"type":"string","description":"","default":"Times on {date}"},
        "time-zone": {"type":"string","description":"","default":"UTC"},
        "time-zone-label": {"type":"string","description":"","default":"Time zone"},
        "time-zones": {"type":"string","description":"","default":""},
        "value": {"type":"string","description":"","default":""}
      },
      "slots": {},
      "tag": "ki-time-slot-picker",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-timeline": {
      "description": "",
      "events": {},
      "props": {
        "label": {"type":"string","description":""},
        "order": {"type":"enum","values":["newest-first","oldest-first"],"description":"","default":"newest-first"}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-timeline",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-timeline-item": {
      "description": "",
      "events": {},
      "props": {
        "datetime": {"type":"string","description":""},
        "details-label": {"type":"string","description":"","default":"Details"},
        "icon-name": {"type":"string","description":""},
        "tone": {"type":"enum","values":["danger","neutral","primary","success","warning"],"description":"","default":"neutral"}
      },
      "slots": {
        "": "",
        "details": "",
        "start": ""
      },
      "tag": "ki-timeline-item",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-toast": {
      "description": "",
      "events": {
        "ki-dismiss": ""
      },
      "props": {
        "dismiss-label": {"type":"string","description":"","default":"Dismiss"},
        "dismissed": {"type":"boolean","description":"","default":false},
        "dismissible": {"type":"boolean","description":"","default":true},
        "duration": {"type":"number","description":"","minimum":0},
        "heading": {"type":"string","description":""},
        "queued": {"type":"boolean","description":"","default":false},
        "tone": {"type":"enum","values":["danger","info","neutral","success","warning"],"description":"","default":"neutral"}
      },
      "slots": {
        "": "",
        "action": ""
      },
      "tag": "ki-toast",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-toaster": {
      "description": "",
      "events": {},
      "props": {
        "label": {"type":"string","description":"","default":"Notifications"},
        "max": {"type":"number","description":"","default":3,"minimum":1},
        "placement": {"type":"enum","values":["bottom-center","bottom-end","top-center","top-end"],"description":"","default":"bottom-end"}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-toaster",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-tool-call": {
      "description": "",
      "events": {
        "ki-tool-retry": ""
      },
      "props": {
        "approval-label": {"type":"string","description":"","default":"Needs approval"},
        "done-label": {"type":"string","description":"","default":"Done"},
        "duration": {"type":"number","description":"","minimum":0},
        "error-label": {"type":"string","description":"","default":"Error"},
        "failed-label": {"type":"string","description":"","default":"Failed"},
        "input-label": {"type":"string","description":"","default":"Input"},
        "locale": {"type":"string","description":""},
        "name": {"type":"string","description":"","required":true},
        "open": {"type":"boolean","description":""},
        "output-label": {"type":"string","description":"","default":"Output"},
        "passive": {"type":"boolean","description":"","default":false},
        "pending-label": {"type":"string","description":"","default":"Pending"},
        "retry-label": {"type":"string","description":"","default":"Retry"},
        "retryable": {"type":"boolean","description":"","default":false},
        "running-label": {"type":"string","description":"","default":"Running"},
        "status": {"type":"enum","values":["approval","done","failed","pending","running"],"description":"","default":"pending"},
        "title": {"type":"string","description":""}
      },
      "slots": {
        "error": "",
        "input": "",
        "output": ""
      },
      "tag": "ki-tool-call",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-toolbar": {
      "description": "",
      "events": {},
      "props": {
        "hide-on-scroll": {"type":"boolean","description":"","default":false},
        "label": {"type":"string","description":"","required":true},
        "orientation": {"type":"enum","values":["horizontal","vertical"],"description":"","default":"horizontal"},
        "tone": {"type":"enum","values":["standard","vibrant"],"description":"","default":"standard"},
        "variant": {"type":"enum","values":["docked","floating","inline"],"description":"","default":"floating"}
      },
      "slots": {
        "": "",
        "fab": ""
      },
      "tag": "ki-toolbar",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-tooltip": {
      "description": "",
      "events": {},
      "props": {
        "for": {"type":"string","description":"","format":"idref"},
        "heading": {"type":"string","description":""},
        "label": {"type":"string","description":"","default":""},
        "placement": {"type":"enum","values":["bottom","end","start","top"],"description":"","default":"top"}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-tooltip",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-top-nav": {
      "description": "",
      "events": {},
      "props": {
        "collapse-at": {"type":"string","description":"","default":"48rem"},
        "heading-level": {"type":"number","description":"","default":1},
        "label": {"type":"string","description":"","default":"Main"},
        "navigation-label": {"type":"string","description":"","default":"Open navigation"},
        "overflow-label": {"type":"string","description":"","default":"More actions"},
        "scroll-behavior": {"type":"enum","values":["collapse","elevate","none"],"description":"","default":"elevate"},
        "size": {"type":"enum","values":["lg","md","sm","xl"],"description":"","default":"md"},
        "sticky": {"type":"boolean","description":"","default":false},
        "subtitle": {"type":"string","description":"","default":""},
        "title": {"type":"string","description":"","default":""},
        "title-align": {"type":"enum","values":["center","start"],"description":"","default":"start"},
        "variant": {"type":"enum","values":["app-bar","header"],"description":"","default":"header"}
      },
      "slots": {
        "": "",
        "actions": "",
        "brand": "",
        "leading": "",
        "search": ""
      },
      "tag": "ki-top-nav",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-tour": {
      "actionDetails": {
        "ki-step-change": {"current":{"type":"nonnegative-integer"},"target":{"type":"string","maxLength":1024}},
        "ki-tour-end": {"current":{"type":"nonnegative-integer"},"reason":{"type":"string","maxLength":11,"values":["finish","skip","escape","unavailable"]}}
      },
      "description": "",
      "activationEvent": "ki-tour-end",
      "events": {
        "ki-step-change": "",
        "ki-tour-end": ""
      },
      "props": {
        "back-label": {"type":"string","description":"","default":"Back"},
        "current": {"type":"number","description":"","default":0},
        "finish-label": {"type":"string","description":"","default":"Finish"},
        "indicator-label": {"type":"string","description":"","default":"Tour progress"},
        "next-label": {"type":"string","description":"","default":"Next"},
        "open": {"type":"boolean","description":"","default":false},
        "progress-label": {"type":"string","description":"","default":"Step {step} of {total}"},
        "skip-label": {"type":"string","description":"","default":"Skip tour"},
        "value": {"type":"string","description":"","default":""}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-tour",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-tour-step": {
      "description": "",
      "events": {},
      "props": {
        "for": {"type":"string","description":"","default":"","required":true,"format":"idref"},
        "heading": {"type":"string","description":"","default":"","required":true}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-tour-step",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-transcript": {
      "actionDetails": {
        "ki-seek": {"time":{"type":"number"}}
      },
      "description": "",
      "activationEvent": "ki-seek",
      "events": {
        "ki-seek": ""
      },
      "props": {
        "copied-label": {"type":"string","description":"","default":"Copied"},
        "copy-error-label": {"type":"string","description":"","default":"Could not copy the transcript"},
        "copy-label": {"type":"string","description":"","default":"Copy transcript"},
        "empty-label": {"type":"string","description":"","default":"No transcript available"},
        "error-label": {"type":"string","description":"","default":"Could not load the transcript"},
        "for": {"type":"string","description":"","format":"idref"},
        "heading": {"type":"string","description":"","default":"Transcript"},
        "loading-label": {"type":"string","description":"","default":"Loading transcript"},
        "no-results-label": {"type":"string","description":"","default":"No matching transcript segments"},
        "search-label": {"type":"string","description":"","default":"Search the transcript"},
        "search-placeholder-label": {"type":"string","description":"","default":"Search"},
        "searchable": {"type":"boolean","description":"","default":false},
        "seek-label": {"type":"string","description":"","default":"Play from {time}"},
        "segments": {"type":"string","description":""},
        "src": {"type":"string","description":"","format":"url"}
      },
      "slots": {},
      "tag": "ki-transcript",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-tree": {
      "description": "",
      "events": {
        "ki-move": "",
        "ki-selection-change": ""
      },
      "props": {
        "cancel-label": {"type":"string","description":"","default":"Move cancelled: {item}"},
        "destination-label": {"type":"string","description":"","default":"{parent}, position {position}"},
        "label": {"type":"string","description":"","default":"Tree"},
        "pickup-label": {"type":"string","description":"","default":"Picked up {item}"},
        "reorderable": {"type":"boolean","description":"","default":false},
        "request-label": {"type":"string","description":"","default":"Move requested: {item} to {parent}, position {position}"},
        "selection": {"type":"enum","values":["multiple","none","single"],"description":"","default":"single"}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-tree",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-tree-item": {
      "description": "",
      "events": {
        "ki-collapse": "",
        "ki-expand": "",
        "ki-load": ""
      },
      "props": {
        "disabled": {"type":"boolean","description":"","default":false},
        "expanded": {"type":"boolean","description":"","default":false},
        "href": {"type":"string","description":"","format":"url"},
        "icon-name": {"type":"string","description":""},
        "lazy": {"type":"boolean","description":"","default":false},
        "loading-label": {"type":"string","description":"","default":"Loading"},
        "selected": {"type":"boolean","description":"","default":false}
      },
      "slots": {
        "": "",
        "end": ""
      },
      "tag": "ki-tree-item",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-user-menu": {
      "actionDetails": {
        "ki-select": {"value":{"type":"string","maxLength":1024}}
      },
      "description": "",
      "activationEvent": "ki-select",
      "events": {
        "ki-select": ""
      },
      "props": {
        "avatar-initials": {"type":"string","description":""},
        "avatar-src": {"type":"string","description":"","format":"url"},
        "dark-label": {"type":"string","description":"","default":"Dark"},
        "email": {"type":"string","description":"","default":""},
        "light-label": {"type":"string","description":"","default":"Light"},
        "menu-label": {"type":"string","description":"","default":"Account"},
        "name": {"type":"string","description":"","default":"","required":true},
        "open": {"type":"boolean","description":"","default":false},
        "sign-out-label": {"type":"string","description":"","default":"Sign out"},
        "system-label": {"type":"string","description":"","default":"System"},
        "theme": {"type":"enum","values":["dark","light","system"],"description":""},
        "theme-label": {"type":"string","description":"","default":"Theme"},
        "trigger-label": {"type":"string","description":"","default":"Account: {name}"},
        "value": {"type":"string","description":"","default":""},
        "workspace": {"type":"string","description":"","default":""}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-user-menu",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-video": {
      "description": "",
      "events": {},
      "props": {
        "error-label": {"type":"string","description":"","default":"Video could not be played"},
        "label": {"type":"string","description":"","required":true}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-video",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-voice-input": {
      "actionDetails": {
        "ki-record-request": {"action":{"type":"string","maxLength":5},"maxDuration":{"type":"number"}}
      },
      "description": "",
      "activationEvent": "ki-record-request",
      "events": {
        "ki-record-request": ""
      },
      "props": {
        "added-label": {"type":"string","description":"","default":"Added to prompt"},
        "capture": {"type":"enum","values":["host","local"],"description":"","default":"local"},
        "denied-label": {"type":"string","description":"","default":"Microphone access was denied"},
        "elapsed": {"type":"number","description":"","default":0,"minimum":0},
        "for": {"type":"string","description":"","format":"idref"},
        "level": {"type":"number","description":"","default":0,"minimum":0,"maximum":1},
        "level-label": {"type":"string","description":"","default":"Microphone level"},
        "listening-label": {"type":"string","description":"","default":"Listening"},
        "max-duration": {"type":"number","description":"","default":0,"minimum":0},
        "permission-label": {"type":"string","description":"","default":"Requesting microphone access"},
        "start-label": {"type":"string","description":"","default":"Start dictation"},
        "state": {"type":"enum","values":["denied","idle","listening","permission","transcribing"],"description":"","default":"idle"},
        "stop-label": {"type":"string","description":"","default":"Stop dictation"},
        "transcribing-label": {"type":"string","description":"","default":"Transcribing"},
        "transcript": {"type":"string","description":""},
        "unavailable-label": {"type":"string","description":"","default":"Microphone capture is unavailable"}
      },
      "slots": {},
      "tag": "ki-voice-input",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-wizard": {
      "description": "",
      "activationEvent": "ki-finish",
      "events": {
        "ki-finish": ""
      },
      "props": {
        "back-label": {"type":"string","description":"","default":"Back"},
        "choose-label": {"type":"string","description":"","default":"Choose"},
        "count-label": {"type":"string","description":"","default":"Step {current} of {total}"},
        "current": {"type":"string","description":""},
        "current-label": {"type":"string","description":"","default":"Current"},
        "done-label": {"type":"string","description":"","default":"Completed"},
        "error-label": {"type":"string","description":"","default":"Check this step"},
        "finish-label": {"type":"string","description":"","default":"Finish"},
        "integer-label": {"type":"string","description":"","default":"Enter a whole number."},
        "label": {"type":"string","description":"","default":"Setup","required":true},
        "linear": {"type":"boolean","description":"","default":true},
        "max-length-label": {"type":"string","description":"","default":"Enter no more than {limit} characters."},
        "min-length-label": {"type":"string","description":"","default":"Enter at least {limit} characters."},
        "next-label": {"type":"string","description":"","default":"Next"},
        "status-label": {"type":"string","description":""},
        "upcoming-label": {"type":"string","description":"","default":"Not started"}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-wizard",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-wizard-step": {
      "description": "",
      "events": {},
      "props": {
        "active": {"type":"boolean","description":"","default":true},
        "choose-label": {"type":"string","description":"","default":"Choose"},
        "description": {"type":"string","description":""},
        "integer-label": {"type":"string","description":"","default":"Enter a whole number."},
        "label": {"type":"string","description":"","required":true},
        "max-length-label": {"type":"string","description":"","default":"Enter no more than {limit} characters."},
        "min-length-label": {"type":"string","description":"","default":"Enter at least {limit} characters."},
        "step-id": {"type":"string","description":""}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-wizard-step",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-workflow": {
      "actionDetails": {
        "ki-node-activate": {"id":{"type":"string","maxLength":128}}
      },
      "description": "",
      "activationEvent": "ki-node-activate",
      "events": {
        "ki-node-activate": ""
      },
      "props": {
        "actions-label": {"type":"string","description":"","default":"Workflow actions"},
        "active-label": {"type":"string","description":"","default":"Active"},
        "add-label": {"type":"string","description":"","default":"Add step"},
        "canvas-label": {"type":"string","description":"","default":"Show canvas"},
        "connect-label": {"type":"string","description":"","default":"Connect to"},
        "connections-label": {"type":"string","description":"","default":"Connections"},
        "delete-connection-label": {"type":"string","description":"","default":"Delete connection"},
        "delete-step-label": {"type":"string","description":"","default":"Delete step"},
        "disconnect-label": {"type":"string","description":"","default":"Remove connection to"},
        "done-label": {"type":"string","description":"","default":"Done"},
        "edges": {"type":"string","description":""},
        "edit-controls-label": {"type":"string","description":"","default":"Edit workflow"},
        "empty-label": {"type":"string","description":"","default":"No steps"},
        "failed-label": {"type":"string","description":"","default":"Failed"},
        "fit-label": {"type":"string","description":"","default":"Fit to view"},
        "label": {"type":"string","description":"","default":"Workflow","required":true},
        "list-label": {"type":"string","description":"","default":"Show list"},
        "list-view": {"type":"boolean","description":"","default":false},
        "move-down-label": {"type":"string","description":"","default":"Move down"},
        "move-label": {"type":"string","description":"","default":"Move step"},
        "move-left-label": {"type":"string","description":"","default":"Move left"},
        "move-right-label": {"type":"string","description":"","default":"Move right"},
        "move-up-label": {"type":"string","description":"","default":"Move up"},
        "new-step-label": {"type":"string","description":"","default":"New step {number}"},
        "new-step-type": {"type":"string","description":"","default":"Action"},
        "running-label": {"type":"string","description":"","default":"Running"},
        "selected": {"type":"string","description":"","default":""},
        "updated-label": {"type":"string","description":"","default":"Workflow updated: {action}"},
        "view-controls-label": {"type":"string","description":"","default":"Workflow view"},
        "waiting-label": {"type":"string","description":"","default":"Waiting"},
        "zoom-in-label": {"type":"string","description":"","default":"Zoom in"},
        "zoom-label": {"type":"string","description":"","default":"Zoom {percent}%"},
        "zoom-out-label": {"type":"string","description":"","default":"Zoom out"}
      },
      "slots": {
        "": "",
        "action": ""
      },
      "tag": "ki-workflow",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-workflow-node": {
      "description": "",
      "events": {},
      "props": {
        "done-label": {"type":"string","description":"","default":"Done"},
        "failed-label": {"type":"string","description":"","default":"Failed"},
        "heading": {"type":"string","description":"","default":"","required":true},
        "icon-name": {"type":"string","description":"","default":"square-dashed"},
        "running-label": {"type":"string","description":"","default":"Running"},
        "selected": {"type":"boolean","description":"","default":false},
        "status": {"type":"enum","values":["done","failed","running","waiting"],"description":""},
        "status-text": {"type":"string","description":""},
        "step-id": {"type":"string","description":"","default":"","required":true},
        "type": {"type":"string","description":"","default":""},
        "waiting-label": {"type":"string","description":"","default":"Waiting"},
        "x": {"type":"number","description":""},
        "y": {"type":"number","description":""}
      },
      "slots": {
        "": ""
      },
      "tag": "ki-workflow-node",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "ki-writing-assistant": {
      "actionDetails": {
        "ki-writing-action": {"id":{"type":"string","maxLength":128},"option":{"type":"string","maxLength":128,"optional":true},"value":{"type":"string","maxLength":1024},"requestId":{"type":"number"}}
      },
      "description": "",
      "activationEvent": "ki-writing-action",
      "events": {
        "ki-writing-action": ""
      },
      "props": {
        "accept-label": {"type":"string","description":"","default":"Accept suggestion"},
        "actions": {"type":"string","description":""},
        "ai-label": {"type":"string","description":"","default":"AI"},
        "ai-popover-label": {"type":"string","description":"","default":"About this content"},
        "ai-trigger-label": {"type":"string","description":"","default":"AI-generated: about this content"},
        "back-label": {"type":"string","description":"","default":"Back to writing actions"},
        "fix-label": {"type":"string","description":"","default":"Fix spelling and grammar"},
        "for": {"type":"string","description":"","required":true,"format":"idref"},
        "friendly-label": {"type":"string","description":"","default":"Friendly"},
        "improve-label": {"type":"string","description":"","default":"Improve writing"},
        "loading": {"type":"boolean","description":"","default":false},
        "menu-label": {"type":"string","description":"","default":"Writing assistant"},
        "next-label": {"type":"string","description":"","default":"Next version"},
        "original-label": {"type":"string","description":"","default":"Original"},
        "previous-label": {"type":"string","description":"","default":"Previous version"},
        "professional-label": {"type":"string","description":"","default":"Professional"},
        "reject-label": {"type":"string","description":"","default":"Reject suggestion"},
        "rewrite-label": {"type":"string","description":"","default":"Suggested rewrite"},
        "shorter-label": {"type":"string","description":"","default":"Make it shorter"},
        "stop-label": {"type":"string","description":"","default":"Stop"},
        "suggestion": {"type":"string","description":""},
        "tone-label": {"type":"string","description":"","default":"Change tone"},
        "translate-label": {"type":"string","description":"","default":"Translate"},
        "version": {"type":"number","description":"","minimum":1},
        "version-label": {"type":"string","description":"","default":"Version {version} of {total}"},
        "versions": {"type":"string","description":""},
        "writing-label": {"type":"string","description":"","default":"Writing…"}
      },
      "slots": {},
      "tag": "ki-writing-assistant",
      "whenNotToUse": "",
      "whenToUse": ""
    },
    "li": {
      "description": "One item in an ordered list.",
      "events": {},
      "props": {
        "data-ki-block-layout": {"description":"A named layout used in an expanded Kimen page pattern.","type":"enum","values":["step-done","step-current","step-todo"]},
        "tabindex": {"description":"Programmatic focus target for an onboarding tour step.","type":"enum","values":["-1"]}
      },
      "slots": {
        "": "The content of this list item."
      },
      "tag": "li",
      "whenToUse": "Present a step or recommendation inside an ordered list.",
      "whenNotToUse": "Use only inside ol. Never bind an action."
    },
    "main": {
      "description": "A native main landmark for catalog content.",
      "events": {},
      "props": {
        "aria-label": {"description":"The accessible name for this region.","type":"string"},
        "data-ki-block-layout": {"description":"A named layout used in an expanded Kimen page pattern.","type":"enum","values":["states","settings-group","settings-groups","pricing","dashboard","report","agent-workspace","chat-welcome","create-record","list-detail-list","list-detail-record","onboarding"]}
      },
      "slots": {
        "": "The content of this region."
      },
      "tag": "main",
      "whenNotToUse": "Use a div for layout without a landmark. Never bind an action.",
      "whenToUse": "Contain the main content of a standalone generated page."
    },
    "nav": {
      "description": "A native nav landmark for catalog content.",
      "events": {},
      "props": {
        "aria-label": {"description":"The accessible name for this region.","type":"string"},
        "data-ki-block-layout": {"description":"A named layout used in an expanded Kimen page pattern.","type":"enum","values":["settings-nav","pane"]}
      },
      "slots": {
        "": "The content of this region."
      },
      "tag": "nav",
      "whenNotToUse": "Use a div for layout without a landmark. Never bind an action.",
      "whenToUse": "Group controls for navigating this surface."
    },
    "ol": {
      "description": "A native list of items in meaningful order.",
      "events": {},
      "props": {
        "data-ki-block-layout": {"description":"A named layout used in an expanded Kimen page pattern.","type":"enum","values":["checklist"]},
        "role": {"type":"enum","values":["list"],"description":"Preserve ordered-list semantics when markers are styled."}
      },
      "slots": {
        "": "Only li children, in reading order."
      },
      "tag": "ol",
      "whenToUse": "Present steps or numbered recommendations.",
      "whenNotToUse": "Use a region for independent groups of content. Never bind an action."
    },
    "p": {
      "description": "A native paragraph (`<p>`) of running text that takes the host page's typography.",
      "events": {},
      "props": {
        "data-ki-block-layout": {"description":"A named layout used in an expanded Kimen page pattern.","type":"enum","values":["visually-hidden","step-number"]},
        "role": {"type":"enum","values":["status"],"description":"Announce updated status text politely."}
      },
      "slots": {
        "": "Text with optional strong, em and inline ki-citation children."
      },
      "tag": "p",
      "whenNotToUse": "Do not use it as a heading, to hold layout, images or interactive controls beyond citations. Never bind an action.",
      "whenToUse": "Write one paragraph of explanatory text in a generated panel."
    },
    "section": {
      "description": "A native section landmark for catalog content.",
      "events": {},
      "props": {
        "aria-label": {"description":"The accessible name for this region.","type":"string"},
        "data-ki-block-layout": {"description":"A named layout used in an expanded Kimen page pattern.","type":"enum","values":["states","settings-group","settings-groups","pricing","dashboard","report","agent-workspace","chat-welcome","create-record","list-detail-list","list-detail-record","onboarding","settings-card","danger-zone","plan","plan-recommended","pane","form-section","record-detail"]},
        "role": {"type":"enum","values":["group"],"description":"Identify a named form group without adding a landmark."}
      },
      "slots": {
        "": "The content of this region."
      },
      "tag": "section",
      "whenNotToUse": "Use a div for layout without a landmark. Never bind an action.",
      "whenToUse": "Group content with its own accessible name."
    },
    "strong": {
      "description": "Native strong importance (`<strong>`) inside a heading, a paragraph or another emphasis element.",
      "events": {},
      "props": {},
      "slots": {
        "": "Text, with optional `strong` and `em` children. No other element: headings, paragraphs, layout, images and components are rejected as invalid-child."
      },
      "tag": "strong",
      "whenNotToUse": "Do not use it for whole paragraphs, as a heading or for a status (use ki-badge). Never bind an action.",
      "whenToUse": "Mark the figure or phrase of a sentence that matters most, such as a total."
    },
    "table": {
      "description": "A native data table (`<table>`) for reading records that share the same fields. It is never sorted or selected from a spec.",
      "events": {},
      "props": {},
      "slots": {
        "": "In this order: at most one `caption`, at most one `thead`, then any number of `tbody`. No text and no other element: anything else is rejected as invalid-child."
      },
      "tag": "table",
      "whenNotToUse": "Do not use it for layout (use a div), for a list of single items (use ki-list) or inside a cell: tables never nest. Never bind an action.",
      "whenToUse": "Show records with the same fields side by side, such as orders and their status. Put it in the default slot of a ki-table, and leave its `selectable` off: a table from a spec is never sorted or selected."
    },
    "tbody": {
      "description": "A native body row group of a table (`<tbody>`) that holds its records as rows.",
      "events": {},
      "props": {},
      "slots": {
        "": "Only `tr` rows. No text and no other element: anything else is rejected as invalid-child."
      },
      "tag": "tbody",
      "whenNotToUse": "Do not use it outside a table or before its caption or thead. A totals row is one more body row. Never bind an action.",
      "whenToUse": "Hold the body rows of a table, after its thead. A table may hold several to group its rows."
    },
    "td": {
      "description": "A native data cell (`<td>`) of a table row.",
      "events": {},
      "props": {},
      "slots": {
        "": "Text, native elements and catalog components, as in a layout `div`. Never a table or a table part: they are rejected as invalid-child."
      },
      "tag": "td",
      "whenNotToUse": "Do not use it outside a tr, and never put a table in it. A cell spans exactly one row and one column. Never bind an action on the cell itself.",
      "whenToUse": "Hold one field of a record: text, a ki-badge for a status, or a ki-button that acts on the record."
    },
    "th": {
      "description": "A native header cell (`<th>`) that heads a column or a row of a table.",
      "events": {},
      "props": {
        "scope": {"description":"What the cell heads: `col` for the column below it, `row` for the rest of its row. Optional: without it the browser infers it.","type":"enum","values":["col","row"]}
      },
      "slots": {
        "": "Text, native elements and catalog components, as in a layout `div`. Never a table or a table part: they are rejected as invalid-child."
      },
      "tag": "th",
      "whenNotToUse": "Do not use it outside a tr or only to make text bold. A spec cannot sort a column. Never bind an action.",
      "whenToUse": "Head each column in the header row (scope `col`) and, when one field identifies the record, head each body row with it (scope `row`)."
    },
    "thead": {
      "description": "The native header row group of a table (`<thead>`) that holds the row of column headers.",
      "events": {},
      "props": {},
      "slots": {
        "": "Only `tr` rows. No text and no other element: anything else is rejected as invalid-child."
      },
      "tag": "thead",
      "whenNotToUse": "Do not use it outside a table, after a tbody, or twice in one table. Never bind an action.",
      "whenToUse": "Hold the header row of a table, after its caption and before its body."
    },
    "tr": {
      "description": "A native table row (`<tr>`) of header and data cells.",
      "events": {},
      "props": {},
      "slots": {
        "": "Only `th` and `td` cells. No text and no other element: anything else is rejected as invalid-child."
      },
      "tag": "tr",
      "whenNotToUse": "Do not use it outside a thead or a tbody, or to lay content out in a row (use a div with direction row). A row is never selected or clicked: never bind an action.",
      "whenToUse": "Hold one record, or the header row, inside a thead or a tbody."
    }
  }
};
