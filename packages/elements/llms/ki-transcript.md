# ki-transcript

> An ordered, searchable transcript synchronized to a recording.

## When to use

pair an audio or video recording with text readers can explore and copy.

## When not to use

closed captions over a video or a conversation thread.

## Examples

# ki-transcript

Read and search a transcript synchronized with a recording.

```html
<ki-transcript heading="Design sync" searchable
  segments='[{"start":0,"end":4,"speaker":"Ana","text":"Ready to start?"},{"start":4,"end":11,"speaker":"Leo","text":"Yes, let’s begin."}]'>
</ki-transcript>
```

```html
<ki-audio id="meeting" src="/media/meeting.mp3"></ki-audio>
<ki-transcript for="meeting" src="/media/meeting.vtt" searchable></ki-transcript>
```

For a guarded MCP Apps surface, supply inline `segments`.

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-transcript`: the default, only the tokens ki-transcript needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `copied-label` (string, default 'Copied'): Feedback after copying.
- `copy-error-label` (string, default 'Could not copy the transcript'): Feedback when copying fails.
- `copy-label` (string, default 'Copy transcript'): Accessible copy action name.
- `empty-label` (string, default 'No transcript available'): Status when the transcript has no cues.
- `error-label` (string, default 'Could not load the transcript'): Status when a WebVTT resource cannot be read.
- `heading` (string, default 'Transcript'): Visible heading and cue list name.
- `loading-label` (string, default 'Loading transcript'): Status while loading WebVTT.
- `no-results-label` (string, default 'No matching transcript segments'): Status when nothing matches the current search.
- `search-label` (string, default 'Search the transcript'): Accessible search field name.
- `search-placeholder-label` (string, default 'Search'): Search placeholder.
- `searchable` (boolean, default false): Offer a search field for speaker names and words.
- `seek-label` (string, default 'Play from {time}'): Accessible cue action name. The timestamp replaces {time}.
- `segments` (string): Ordered cue data with times in seconds. HTML accepts a JSON array.
- `src` (string | undefined, URL): WebVTT source. Offline surfaces require inline segments.
- `for` (string | undefined, ID of another element of the same spec): ID of a same-root ki-audio or ki-video. Video uses its authored native video.

## Slots

None.

## Parts

- `cue`: One cue, including a timestamp and optional speaker.
- `list`: Ordered list of cues.
- `panel`: Outer transcript surface.
- `time`: Timestamp or keyboard-operable seek control.
- `toolbar`: Heading, search and copy tools.

## Events

- `ki-seek` (CustomEvent<{ time: number }>): Reports a cue the reader chose and the requested time in seconds.

## Methods

None.

## CSS custom properties

- `--ki-button-sm-radius`: Corner radius for sm buttons, linked to the component radius scale. Default: onmars `var(--ki-radius-component-sm)`, material3 `var(--ki-radius-round)`.
- `--ki-button-xs-font-size`: 12px text for the extra-small size. Default: `var(--ki-typography-size-caption-2)`.
- `--ki-button-xs-height`: dimension used by the button component for xs height. Default: `var(--ki-space-7xl)`.
- `--ki-button-xs-line-height`: dimension used by the button component for xs line height (caption_2 16px, the same height as caption_1). Default: `var(--ki-typography-line-height-caption-2)`.
- `--ki-button-xs-padding-inline`: Border-inclusive inline inset at xs (6px). The label adds --ki-button-label-padding-inline (4px). Default: `var(--ki-space-sm)`.
- `--ki-button-xs-radius`: Corner radius for xs buttons, linked to the component radius scale. Default: onmars `var(--ki-radius-component-xs)`, material3 `var(--ki-radius-round)`.
- `--ki-card-body-padding`: dimension used by the card component for body padding. Default: `var(--ki-space-3xl)`.
- `--ki-card-gap`: 12px gap between card regions. Material 3 uses zero. Default: onmars `var(--ki-space-xl)`, material3 `var(--ki-space-zero)`.
- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it (spec 045 A1). Default: `var(--ki-size-target-min)`.
- `--ki-focus-primary`: 3px brand-colored focus glow. Onmars uses 20% opacity in light mode. Pair with an opaque outline. Default: `0 0 0 var(--ki-shadow-ring) var(--ki-outline-primary-base-em-alpha)`.
- `--ki-focus-ring-color`: Colour of the keyboard focus ring every focusable component draws: 3:1 or more against the page in every theme and scheme. Default: onmars `light-dark(#bb4e2a,#c5735a)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-focus-ring-offset`: Gap between a focusable component and its keyboard focus ring. Default: `var(--ki-space-xxs)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-input-font-size`: dimension used by the input component for font size. Default: `var(--ki-typography-size-body-1)`.
- `--ki-input-sm-font-size`: Text size override for a small input. Defaults to caption-2 in Input and the input text role in Transcript. Default: `initial`.
- `--ki-layout-rule-width`: The width of a hairline rule separating adjacent content. Default: `var(--ki-size-border-hairline)`.
- `--ki-layout-spacing-md`: The md spacing step for a stack or grid gap. Default: `var(--ki-space-md)`.
- `--ki-layout-spacing-xs`: The xs spacing step for a stack or grid gap. Default: `var(--ki-space-xs)`.
- `--ki-motion-duration-fast`: Fast interaction transition duration. Default: onmars `var(--ki-duration-fast)`, material3 `100ms`.
- `--ki-motion-easing-standard`: Standard interaction transition easing curve. Default: onmars `var(--ki-easing-standard)`, material3 `cubic-bezier(0.2,0,0,1)`.
- `--ki-motion-scale-pressed`: Scale of a held action. Default: `var(--ki-scale-pressed)`.
- `--ki-outline-low-em`: semantic color for outline low em. Default: onmars `light-dark(rgba(24,22,19,0.1),rgba(255,250,240,0.1))`, material3 `light-dark(#e7e0ec,#36343b)`.
- `--ki-surface-hover-overlay`: semantic color for surface hover overlay. Default: onmars `light-dark(var(--ki-color-white-5),var(--ki-color-black-5))`, material3 `light-dark(rgba(29,27,32,0.08),var(--ki-color-white-8))`.
- `--ki-transcript-cue-hover-color`: Cue hover color. Default: `var(--ki-list-item-hover-bg)`.
- `--ki-transcript-current-bg`: Current bg. Default: `var(--ki-list-item-selected-bg)`.
- `--ki-transcript-current-fg`: Current fg. Default: `var(--ki-list-item-selected-fg)`.
- `--ki-transcript-current-marker-color`: Current marker color. Default: `var(--ki-list-item-selected-fg)`.
- `--ki-transcript-panel-bg`: Panel bg. Default: `var(--ki-card-bg)`.
- `--ki-transcript-panel-fg`: Panel fg. Default: `var(--ki-card-fg)`.
- `--ki-transcript-panel-radius`: Panel radius. Default: `var(--ki-card-radius)`.
- `--ki-transcript-time-link-color`: Time link color. Default: `var(--ki-link-fg)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-family-mono`: semantic font family for typography family mono. Default: `var(--ki-font-family-mono)`.
- `--ki-typography-line-height-body-1`: semantic dimension for typography line height body 1. Default: `var(--ki-font-line-height-body-1)`.
- `--ki-typography-line-height-para`: semantic dimension for typography line height para. Default: `var(--ki-font-line-height-para)`.
- `--ki-typography-size-body-1`: semantic dimension for typography size body 1. Default: `var(--ki-font-size-body-1)`.
- `--ki-typography-size-body-2`: semantic dimension for typography size body 2. Default: `var(--ki-font-size-body-2)`.
- `--ki-typography-size-caption-2`: semantic dimension for typography size caption 2. Default: `var(--ki-font-size-caption-2)`.
- `--ki-typography-weight-body-medium`: semantic font weight for typography weight body medium. Default: `var(--ki-font-weight-body-medium)`.
- `--ki-typography-weight-body-normal`: semantic font weight for typography weight body normal. Default: `var(--ki-font-weight-body-normal)`.
- `--ki-typography-weight-body-semibold`: semantic font weight for typography weight body semibold. Default: `var(--ki-font-weight-body-semibold)`.
