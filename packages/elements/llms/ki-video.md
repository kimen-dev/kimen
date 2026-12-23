# ki-video

> A themed video surface: a calm poster facade with exactly one accessible play control over a slotted native `<video>` element. From the first activation on, playback, scrubbing, volume, captions and fullscreen belong to the native player — Kimen ships no custom chrome.

## When to use

playable content the person deliberately chooses to watch —
product tours, talks, tutorials, announcements — presented as a poster
with one play control. Slot exactly one native `<video>` carrying its own
`poster`, sources and `<track>` captions, omit `controls` (the component
enables the native chrome the moment the facade yields), and give
the control a `label` (required: the accessible name of the play button).

## When not to use

decorative background or ambient loops (plain CSS and
`<video>` are the tool), audio-only recordings (use ki-audio),
embeds from streaming platforms that ship their own player chrome (use
their embed), or static imagery (use an image, not a video). `autoplay`
on the slotted media is unsupported: the facade's contract is that
playback begins only by explicit user activation — never on scroll,
hover or visibility — so preexisting `autoplay` and `controls` on the
slotted media are cleared when it arrives, and any playback already
running is paused (the native chrome returns at activation).

## Examples

Slot exactly one native `<video>` carrying its own poster, sources and `<track>` captions; `label` names the play control (required — never rendered visually) and the native chrome returns the moment the facade yields:

```html
<ki-video label="Play the product tour">
  <video muted playsinline width="1280" height="720" poster="tour.jpg">
    <source src="tour.webm" type="video/webm" />
    <track kind="captions" srclang="en" label="English" src="tour.en.vtt" />
  </video>
</ki-video>
```

Everything on the media element passes through untouched — offer format fallbacks through multiple `<source>` children, and the native media events (`play`, `pause`, `ended`) keep firing on the element you own; ki-video emits no events of its own:

```html
<ki-video label="Play the setup walkthrough">
  <video width="1280" height="720" poster="walkthrough.jpg">
    <source src="walkthrough.webm" type="video/webm" />
    <source src="walkthrough.mp4" type="video/mp4" />
    <track kind="captions" srclang="en" label="English" src="walkthrough.en.vtt" />
  </video>
</ki-video>
```

The frame fills its container's inline size and the media keeps the intrinsic aspect ratio declared by `width`/`height` (16:9 is a demonstration, not a constraint); `autoplay` and `controls` on arriving media are cleared — playback begins only from the play control:

```html
<ki-video label="Play the workshop recording">
  <video width="800" height="600" poster="workshop.jpg">
    <source src="workshop.mp4" type="video/mp4" />
    <track kind="captions" srclang="en" label="English" src="workshop.en.vtt" />
  </video>
</ki-video>
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-video`: the default, only the tokens ki-video needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `error-label` (string, default 'Video could not be played'): Message shown if the clip fails to load or cannot be played.
- `label` (string, required): Accessible name of the play control ("Play the product tour"). The control is a real button exposing role button with exactly this name; the frame contributes no role, name or state of its own. Documented as required: no default human-language string is baked in, and an unlabeled control renders but fails the accessibility audit. The label is never rendered visually.

## JavaScript properties

None.

## Slots

- (default): Exactly one native `<video>` element carrying its own poster, sources and `<track>` captions.

## Parts

- `frame`: The media frame: radius, clipping, the themed surface.
- `play`: The play control: overlay scrim, glass container and glyph.
- `status`: Loading or playback failure message.

## Events

None.

## Methods

None.

## CSS custom properties

- `--ki-effect-component-primary-default-shadow`: Resting primary surface shadow and inner highlight. Set the shared backdrop filter separately to add blur. Default: onmars `0 0 rgba(0,0,0,0)`, material3 `0px 1px 2px 0px rgba(0,0,0,0.3),0px 1px 3px 1px rgba(0,0,0,0.15)`.
- `--ki-effect-component-primary-hover-shadow`: Hover shadow and inner highlight for primary surfaces. Set the shared backdrop filter separately to add blur. Default: onmars `0 0 rgba(0,0,0,0)`, material3 `0px 1px 2px 0px rgba(0,0,0,0.3),0px 2px 6px 2px rgba(0,0,0,0.15)`.
- `--ki-effect-video-hover-opacity`: Opacity of the added play-container shadow on hover. onmars shows the full primary hover effect over the resting shadow. Default: onmars `var(--ki-scale-unit)`, material3 `0`.
- `--ki-focus-primary`: 3px brand-colored focus glow. Onmars uses 20% opacity in light mode. Pair with an opaque outline. Default: `0 0 0 var(--ki-shadow-ring) var(--ki-outline-primary-base-em-alpha)`.
- `--ki-motion-duration-fast`: Fast interaction transition duration. Default: onmars `var(--ki-duration-fast)`, material3 `100ms`.
- `--ki-motion-duration-medium-1`: Medium motion duration 1. Material 3 uses 250ms and Onmars uses 240ms. Default: onmars `var(--ki-duration-moderate)`, material3 `250ms`.
- `--ki-motion-easing-out`: Decelerating interaction transition easing curve. Default: onmars `var(--ki-easing-out)`, material3 `cubic-bezier(0,0,0,1)`.
- `--ki-motion-easing-standard-accelerate`: Accelerating curve for everyday exits. Default: onmars `var(--ki-easing-in)`, material3 `cubic-bezier(0.3,0,1,1)`.
- `--ki-spacing-media-caption`: Block spacing between a media frame and its caption. Default: `var(--ki-space-xs)`.
- `--ki-surface-black`: semantic color for surface black. Default: `var(--ki-color-black-100)`.
- `--ki-surface-white`: semantic color for surface white. Default: `var(--ki-color-white-100)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-line-height-caption-2`: semantic dimension for typography line height caption 2. Default: `var(--ki-font-line-height-caption-2)`.
- `--ki-typography-size-caption-2`: semantic dimension for typography size caption 2. Default: `var(--ki-font-size-caption-2)`.
- `--ki-video-backdrop-filter`: Complete backdrop filter behind the video play scrim and control. Default: `var(--ki-effect-component-backdrop-filter)`.
- `--ki-video-focus-ring-color`: color used by the video component for the play control focus ring: the keyboard-reachable facade control adopts the ki-dialog/ki-icon-button focus-ring pair verbatim. Default: `var(--ki-focus-ring-color)`.
- `--ki-video-focus-ring-offset`: dimension used by the video component for the play control focus ring offset (ki-dialog precedent). Default: `var(--ki-focus-ring-offset)`.
- `--ki-video-focus-ring-width`: dimension used by the video component for the play control focus ring width (ki-dialog precedent). Default: `var(--ki-focus-ring-width)`.
- `--ki-video-frame-radius`: Corner radius of the video frame. Default: onmars `var(--ki-radius-big-component-xs)`, material3 `var(--ki-radius-component-lg)`.
- `--ki-video-motion-duration`: Duration of the facade fade on dismissal. Reduced motion disables the fade. Default: `var(--ki-motion-duration-fast)`.
- `--ki-video-play-bg`: Play control fill. Its own surface keeps glyph contrast independent of the poster image. Default: onmars `var(--ki-surface-inverse-white)`, material3 `var(--ki-surface-primary-med-em)`.
- `--ki-video-play-border-color`: Border color of the play control. Onmars v2 uses a transparent border. Default: onmars `var(--ki-outline-primary-button-top)`, material3 `var(--ki-outline-none)`.
- `--ki-video-play-border-width`: Width of the play control border when enabled. Default: `var(--ki-size-border-hairline)`.
- `--ki-video-play-fg`: Play glyph color. Pair with the play control fill to preserve contrast in both schemes. Default: onmars `var(--ki-text-inverse-black)`, material3 `var(--ki-text-primary-on-primary)`.
- `--ki-video-play-icon-size`: 28px play glyph inside the play control. Default: `var(--ki-space-9xl)`.
- `--ki-video-play-radius`: 14px corner radius of the play control. Default: onmars `var(--ki-radius-component-xl)`, material3 `var(--ki-radius-round)`.
- `--ki-video-play-shadow`: Elevation shadow and inner highlight of the play control. Default: onmars `0 var(--ki-shadow-distance-1) var(--ki-shadow-distance-1) var(--ki-shadow-spread-1) var(--ki-elevation-shadow),0 var(--ki-shadow-distance-2) var(--ki-shadow-distance-2) var(--ki-shadow-spread-2) var(--ki-elevation-shadow),0 var(--ki-shadow-distance-3) var(--ki-shadow-distance-3) var(--ki-shadow-spread-3) var(--ki-elevation-shadow),0 var(--ki-shadow-distance-4) var(--ki-shadow-distance-4) var(--ki-shadow-spread-4) var(--ki-elevation-shadow),0 var(--ki-shadow-distance-5) var(--ki-shadow-distance-5) var(--ki-shadow-spread-5) var(--ki-elevation-shadow),0 var(--ki-shadow-distance-6) var(--ki-shadow-distance-6) var(--ki-shadow-spread-6) var(--ki-elevation-shadow),var(--ki-shadow-inner-primary-default)`, material3 `0 0 #0000`.
- `--ki-video-play-size`: dimension used by the video component for the play container box: the 56px Icon_button instance of the Size=md Video (the ki-icon-button xl box; the sm variant's 40px box is the scale demo). Default: `var(--ki-space-16xl)`.
- `--ki-video-scrim-color`: Scheme-aware tint behind the play control, with 5% black in light mode and 5% white in dark mode. Default: onmars `var(--ki-inverse-white-alpha-6)`, material3 `var(--ki-transparent-inverse)`.
- `--ki-video-scrim-padding`: dimension used by the video component for the scrim clearance around the play container: Space/3xl, the exact variable bound as the Size=md Play halo padding (16px on every side). Default: onmars `var(--ki-space-3xl)`, material3 `var(--ki-space-zero)`.
- `--ki-video-scrim-radius`: 28px corner radius of the scrim behind the play control. Default: `var(--ki-radius-component-6xl)`.
