# ki-audio

> A recording player with play, pause, a seek timeline, elapsed and total time, playback speed, mute, and an optional transcript link.

## When to use

play a voice note, interview, or other prerecorded audio that a person deliberately starts. Provide a title and the equivalent text transcript URL when available.

## When not to use

show video (use ki-video), play an ambient loop or start playback automatically, or record audio.

## Examples

# Using ki-audio

Offer a voice note or recording with a clear title and an adjacent transcript.

```html
<ki-audio src="/ep4.mp3" title="Interview, episode 4">
  <a slot="transcript" href="/ep4/transcript">Read the transcript</a>
</ki-audio>
```

The transcript remains available without JavaScript. The authored anchor
supplies its own destination and label and takes precedence over
`transcript-href`. In guarded specs, use the `transcript-href` prop.

Set the speeds and translate the control labels in the language of the page.
The seek announcement substitutes the formatted elapsed and total times into
the `time-label` template.

```html
<ki-audio
  lang="es"
  src="/notas/7.mp3"
  title="Nota de voz"
  rates="0.75,1,1.5"
  play-label="Reproducir"
  pause-label="Pausar"
  seek-label="Posición"
  time-label="{elapsed} de {duration}"
  speed-label="Velocidad"
  mute-label="Silenciar"
  unmute-label="Activar sonido"
  transcript-href="/notas/7/transcripcion"
  transcript-label="Leer la transcripción"
  error-label="No se pudo reproducir el audio"
></ki-audio>
```

Listen on the player for `play`, `pause`, `timeupdate` and `ended`. For
example, an experiment can observe completion after the listener reaches the
end of a recording.

```js
const player = document.querySelector('ki-audio');
player?.addEventListener('ended', () => {
  document.querySelector('#next-recording')?.removeAttribute('hidden');
});
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-audio`: the default, only the tokens ki-audio needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `title` (string | undefined, default 'Audio player'): Visible title and accessible name of the player.
- `error-label` (string, default 'Audio could not be played'): Message shown if playback cannot start or the recording fails to load.
- `mute-label` (string, default 'Mute'): Accessible name of the mute button.
- `pause-label` (string, default 'Pause'): Accessible name of the pause button.
- `play-label` (string, default 'Play'): Accessible name of the play button.
- `rates` (string, default '0.75,1,1.25,1.5,2'): Comma-separated playback speeds between 0.25 and 4. Normal speed (1) is always available.
- `seek-label` (string, default 'Seek'): Accessible name of the timeline slider.
- `speed-label` (string, default 'Playback speed'): Accessible label for the playback-rate picker.
- `src` (string, required, URL): Source URL for the recording. Use an HTTP(S) URL or a relative URL.
- `time-label` (string | undefined, default '{elapsed} of {duration}'): Accessible time template. Keep the {elapsed} and {duration} placeholders.
- `transcript-href` (string | undefined, URL): URL for the recording's text transcript. Use an HTTP(S) URL or a relative URL. An authored anchor in the transcript slot takes precedence.
- `transcript-label` (string, default 'Read the transcript'): Text of the link created from transcript-href.
- `unmute-label` (string, default 'Unmute'): Accessible name of the unmute button.

## JavaScript properties

None.

## Slots

- `transcript`: One direct a[href] for script-free HTML. Use transcript-href in guarded specs.

## Parts

- `mute`: Mute and unmute control.
- `play`: Play and pause control.
- `player`: The named group and themed surface.
- `progress`: Played portion of the timeline rail.
- `seek`: Native seek slider.
- `speed`: Native playback-rate picker.
- `status`: Playback failure message.
- `time`: Elapsed and total time readouts.
- `title`: Visible recording title.
- `track`: Timeline rail.
- `transcript`: Link created from transcript-href.

## Events

- `ended` (CustomEvent<void>): Forwarded when the recording ends. The catalog can bind a declared action here.
- `pause` (CustomEvent<void>): Forwarded when native playback pauses.
- `play` (CustomEvent<void>): Forwarded when the native playback state switches to playing.
- `timeupdate` (CustomEvent<void>): Forwarded when the native playback position is updated.

## Methods

- `getCurrentTime()` (Promise<number>): Read the current playback position in seconds for synchronized controls.
- `seek(seconds)` (Promise<void>): Seek to seconds without changing playback state. Waits for the current source's metadata; settles without seeking if the source changes, fails, or the player disconnects.

## CSS custom properties

- `--ki-audio-backdrop-filter`: Complete backdrop filter applied to the player, off by default. Default: `var(--ki-effect-component-no-backdrop-filter)`.
- `--ki-audio-bg`: Background behind the player and transcript link. Default: onmars `var(--ki-card-bg)`, material3 `var(--ki-surface-raised)`.
- `--ki-audio-bg-image`: Optional image painted over the player background. Default: `var(--ki-surface-image-none)`.
- `--ki-audio-border`: Boundary of the player panel. Default: onmars `var(--ki-card-border-color)`, material3 `var(--ki-outline-low-em)`.
- `--ki-audio-fg`: Text on the player background. Default: `var(--ki-text-high-em)`.
- `--ki-audio-progress-bg`: Colour of the elapsed timeline and seek thumb. Default: `var(--ki-surface-primary-med-em)`.
- `--ki-audio-radius`: Corner radius of the player panel. Default: onmars `var(--ki-card-radius)`, material3 `var(--ki-corner-media-panel)`.
- `--ki-audio-speed-bg`: Background of the playback speed selector. Default: onmars `var(--ki-surface-special-light-s0-dark-s1)`, material3 `var(--ki-transparent-inverse)`.
- `--ki-audio-speed-border`: Edge colour of the playback speed selector. Default: onmars `var(--ki-outline-control)`, material3 `var(--ki-outline-none)`.
- `--ki-audio-speed-fg`: Ink of the playback speed selector at rest. Default: onmars `var(--ki-text-high-em)`, material3 `var(--ki-text-primary-high-em)`.
- `--ki-audio-speed-hover-bg`: Background of the hovered speed selector. Default: onmars `var(--ki-surface-special-light-s0-dark-s1)`, material3 `var(--ki-surface-primary-base-em-alpha)`.
- `--ki-audio-speed-hover-border`: Edge colour of the hovered speed selector. Default: onmars `var(--ki-outline-control-hover)`, material3 `var(--ki-outline-none)`.
- `--ki-audio-speed-hover-fg`: Ink of the hovered speed selector. Default: onmars `var(--ki-text-high-em)`, material3 `var(--ki-text-primary-high-em)`.
- `--ki-audio-speed-radius`: Corner radius of the playback speed button. Default: onmars `var(--ki-radius-component-sm)`, material3 `var(--ki-control-compact-pill-radius)`.
- `--ki-audio-title-family`: Font family of the recording title. Default: `var(--ki-typography-family-heading)`.
- `--ki-audio-track-bg`: Colour of the inactive timeline. Default: onmars `var(--ki-surface-s3)`, material3 `var(--ki-outline-control)`.
- `--ki-button-ghost-neutral-disabled-border`: color used by the button component for ghost neutral disabled border. Default: `var(--ki-outline-none)`.
- `--ki-button-ghost-neutral-hover-border`: color used by the button component for ghost neutral hover border. Default: `var(--ki-outline-none)`.
- `--ki-button-ghost-neutral-rest-border`: color used by the button component for ghost neutral rest border. Default: `var(--ki-outline-none)`.
- `--ki-button-primary-neutral-active-bg`: Fill of a pressed primary neutral button. Default: `var(--ki-surface-primary-med-em)`.
- `--ki-button-primary-neutral-disabled-bg`: Disabled neutral primary fill. Pair with the disabled foreground for readable text. Default: `var(--ki-surface-disabled-low-em)`.
- `--ki-button-primary-neutral-disabled-border`: color used by the button component for primary neutral disabled border. Default: `var(--ki-outline-none)`.
- `--ki-button-primary-neutral-disabled-fg`: Disabled neutral primary text color. Pair with the disabled background for readable text. Default: `var(--ki-text-muted)`.
- `--ki-button-primary-neutral-hover-bg`: Fill of the neutral primary button on hover. The overlay supplies the visible hover change. Default: onmars `var(--ki-surface-primary-med-em-hover)`, material3 `var(--ki-surface-primary-med-em)`.
- `--ki-button-primary-neutral-hover-border`: Top and inline border color of the neutral primary button on hover. Transparent in Onmars v2. Default: onmars `var(--ki-outline-primary-button-top)`, material3 `var(--ki-outline-none)`.
- `--ki-button-primary-neutral-hover-fg`: color used by the button component for primary neutral hover foreground. Default: `var(--ki-text-primary-on-primary)`.
- `--ki-button-primary-neutral-rest-bg`: Resting fill of the neutral primary button. Uses the brand color by default. Default: `var(--ki-surface-primary-med-em)`.
- `--ki-button-primary-neutral-rest-border`: Top and inline border color of the neutral primary button at rest. Transparent in Onmars v2. Default: onmars `var(--ki-outline-primary-button-top)`, material3 `var(--ki-outline-none)`.
- `--ki-button-primary-neutral-rest-fg`: color used by the button component for primary neutral rest foreground. Default: `var(--ki-text-primary-on-primary)`.
- `--ki-button-quaternary-neutral-active-bg`: Fill of a pressed quaternary neutral button. Default: onmars `var(--ki-surface-pressed-overlay-inverse)`, material3 `var(--ki-surface-primary-low-em)`.
- `--ki-button-quaternary-neutral-disabled-bg`: color used by the button component for quaternary neutral disabled background. Default: `var(--ki-transparent-inverse)`.
- `--ki-button-quaternary-neutral-disabled-fg`: Disabled text color of the neutral quaternary button. The color alone signals the disabled state. Default: onmars `var(--ki-text-base-em)`, material3 `var(--ki-text-muted)`.
- `--ki-button-quaternary-neutral-hover-bg`: Neutral quaternary hover overlay. It paints over the transparent resting surface. Default: onmars `var(--ki-surface-hover-overlay-inverse)`, material3 `var(--ki-surface-primary-base-em-alpha)`.
- `--ki-button-quaternary-neutral-hover-fg`: Neutral quaternary button text color on hover. Default: onmars `light-dark(var(--ki-text-supporting),var(--ki-inverse-white-alpha-80))`, material3 `var(--ki-text-primary-high-em)`.
- `--ki-button-quaternary-neutral-rest-bg`: color used by the button component for quaternary neutral rest background. Default: `var(--ki-transparent-inverse)`.
- `--ki-button-quaternary-neutral-rest-fg`: Neutral quaternary button text color at rest. Default: onmars `var(--ki-text-supporting)`, material3 `var(--ki-text-primary-high-em)`.
- `--ki-control-border-width`: Stroke width of the boundary of a compact control. Default: `var(--ki-size-border-hairline)`.
- `--ki-control-radius-track`: Corner radius of a track containing adjacent controls. Default: `var(--ki-radius-component-md)`.
- `--ki-control-size-md`: Medium control track height, 40 CSS px at the default root size. Default: `var(--ki-space-12xl)`.
- `--ki-control-size-sm`: Small control track height, 32 CSS px at the default root size. Default: `var(--ki-space-10xl)`.
- `--ki-corner-activity-mark`: Round corners for rings and typing dots. Default: `var(--ki-radius-round)`.
- `--ki-corner-inline`: Small radius for an outline around inline content. Default: `var(--ki-radius-xxs)`.
- `--ki-density-control-offset`: Added to the block size of every scaled control and row (button, icon button, field, select, textarea, option, list item, tab). Components floor the result at ki.size.target-min. Default: `var(--ki-space-zero)`.
- `--ki-density-target-min`: The smallest pointer target any density may produce: 24 x 24 CSS px by default and in compact (WCAG 2.5.8 AA), 44 x 44 in touch (WCAG 2.5.5). It floors a shrinking control but never lifts what a control paints: a control painted smaller extends its target to it, invisibly; rows and tabs grow to it. Default: `var(--ki-size-target-min)`.
- `--ki-focus-primary`: 3px brand-colored focus glow. Onmars uses 20% opacity in light mode. Pair with an opaque outline. Default: `0 0 0 var(--ki-shadow-ring) var(--ki-outline-primary-base-em-alpha)`.
- `--ki-focus-ring-color`: Colour of the keyboard focus ring every focusable component draws: 3:1 or more against the page in every theme and scheme. Default: onmars `light-dark(#bb4e2a,#c5735a)`, material3 `var(--ki-outline-primary-high-em)`.
- `--ki-focus-ring-offset`: Gap between a focusable component and its keyboard focus ring. Default: `var(--ki-space-xxs)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-glyph-size-md`: Medium glyph for body content (20px at the default root size). Default: `var(--ki-space-5xl)`.
- `--ki-glyph-size-sm`: Small glyph for dense layouts (16px at the default root size). Default: `var(--ki-space-3xl)`.
- `--ki-media-layout-inline-max`: Maximum inline size of a self-contained media control panel. Default: `var(--ki-size-surface-md)`.
- `--ki-scale-control-coarse-target`: Minimum grip target when a value scale has a coarse primary pointer. Default: `var(--ki-size-target-touch)`.
- `--ki-scale-control-track-height`: Thickness of the inactive rail of a value scale. Default: `var(--ki-space-xs)`.
- `--ki-select-border-width`: Width of the trigger border (1px). Keep the border color visible against surrounding surfaces. Default: onmars `var(--ki-size-border-hairline)`, material3 `var(--ki-space-xxs)`.
- `--ki-select-indicator-glyph-size`: 8px chevron box inside the 18px indicator slot. Default: `var(--ki-space-md)`.
- `--ki-select-sm-indicator-size`: dimension used by the select component for the sm indicator box (Input-cell 8016:286 sm, composed by Dropdown 12041:1595: icon 16px). Default: `var(--ki-space-3xl)`.
- `--ki-slider-thumb-radius`: Corner radius of the visible grip. Default: onmars `var(--ki-radius-component-xs)`, material3 `var(--ki-radius-round)`.
- `--ki-spacing-action-inset`: Interior space at the edge of an action surface or divider. Default: `var(--ki-space-xs)`.
- `--ki-spacing-block`: Deprecated alias kept for pre-Fase-1 consumers; use ki.space.xl. Default: `var(--ki-space-xl)`.
- `--ki-spacing-media-caption`: Block spacing between a media frame and its caption. Default: `var(--ki-space-xs)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-line-height-body-1`: semantic dimension for typography line height body 1. Default: `var(--ki-font-line-height-body-1)`.
- `--ki-typography-line-height-caption-2`: semantic dimension for typography line height caption 2. Default: `var(--ki-font-line-height-caption-2)`.
- `--ki-typography-size-body-1`: semantic dimension for typography size body 1. Default: `var(--ki-font-size-body-1)`.
- `--ki-typography-size-caption-2`: semantic dimension for typography size caption 2. Default: `var(--ki-font-size-caption-2)`.
- `--ki-typography-underline-offset`: Gap between text and its underline. Default: `var(--ki-size-text-decoration-offset)`.
- `--ki-typography-underline-thickness`: Stroke width of a resting text underline. Default: `var(--ki-size-border-hairline)`.
- `--ki-typography-weight-body-medium`: semantic font weight for typography weight body medium. Default: `var(--ki-font-weight-body-medium)`.
