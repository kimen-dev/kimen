# ki-voice-input

> Dictate into a prompt, preview the returned words and edit before sending.

## When to use

offer microphone capture or host-driven dictation for a prompt or note.

## When not to use

playing an audio file or holding a live voice conversation.

## Examples

# ki-voice-input

Dictate into a prompt that the person can edit before sending.

```html
<ki-prompt-input id="report" label="Report">
  <ki-voice-input slot="tools" for="report" capture="host" max-duration="30"></ki-voice-input>
</ki-prompt-input>
```

```js
const voice = document.querySelector('ki-voice-input');
voice.addEventListener('ki-record-request', ({ detail }) => {
  if (detail.action === 'start') voice.state = 'listening';
  else voice.state = 'transcribing';
});
// Call this after each transcription completes.
await voice.deliverTranscript('List yesterday’s failed runs.');
```

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-voice-input`: the default, only the tokens ki-voice-input needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `added-label` (string, default 'Added to prompt'): Status after the returned words are added to the prompt.
- `capture` ("host" | "local", default 'local'): Local microphone capture, or explicit delegation to the application.
- `denied-label` (string, default 'Microphone access was denied'): Status if microphone permission is denied.
- `elapsed` (number, default 0, minimum 0): Elapsed seconds for a host-managed recording.
- `level` (number, default 0, minimum 0, maximum 1): Current host-supplied signal level between zero and one.
- `level-label` (string, default 'Microphone level'): Accessible name of the recording level measurement.
- `listening-label` (string, default 'Listening'): Status during dictation.
- `max-duration` (number, default 0, minimum 0): Maximum recording length in seconds. Zero leaves the duration unlimited.
- `permission-label` (string, default 'Requesting microphone access'): Status while requesting microphone permission.
- `start-label` (string, default 'Start dictation'): Name of the action that starts dictation.
- `state` ("denied" | "idle" | "listening" | "permission" | "transcribing", default 'idle'): Capture lifecycle. A delegated host sets this as its capture progresses.
- `stop-label` (string, default 'Stop dictation'): Name of the action that ends dictation.
- `for` (string | undefined, ID of another element of the same spec): ID of the same-root ki-prompt-input receiving returned words.
- `transcribing-label` (string, default 'Transcribing'): Status while the host produces a transcript.
- `transcript` (string | undefined): Returned text to append to the linked prompt. Use deliverTranscript for each capture result.
- `unavailable-label` (string, default 'Microphone capture is unavailable'): Status if the microphone cannot be used.

## JavaScript properties

None.

## Slots

None.

## Parts

- `meter`: The level display driven by the host.
- `recording`: The recording capsule in the listening state.
- `status`: The live state message.

## Events

- `ki-record-request` (CustomEvent<{ action: 'start' | 'stop'; maxDuration: number }>): A user asks the host to start or stop delegated capture.
- `ki-recording` (CustomEvent<{ blob: Blob; duration: number }>): Local capture completed. The event delivers the audio Blob to the application.

## Methods

- `deliverTranscript(text)` (Promise<void>): Append one capture result and return to idle, even when consecutive results match.

## CSS custom properties

- `--ki-button-md-padding-inline`: Border-inclusive inline inset at md (10px). The label adds --ki-button-label-padding-inline (4px). Default: `var(--ki-space-lg)`.
- `--ki-button-xs-height`: dimension used by the button component for xs height. Default: `var(--ki-space-7xl)`.
- `--ki-corner-activity-mark`: Round corners for rings and typing dots. Default: `var(--ki-radius-round)`.
- `--ki-focus-ring-width`: Thickness of the keyboard focus ring every focusable component draws (its outline). One token instead of one per component, so a mode or a theme changes every ring at once. Default: `var(--ki-space-xxs)`.
- `--ki-layout-rule-width`: The width of a hairline rule separating adjacent content. Default: `var(--ki-size-border-hairline)`.
- `--ki-layout-spacing-md`: The md spacing step for a stack or grid gap. Default: `var(--ki-space-md)`.
- `--ki-layout-spacing-xs`: The xs spacing step for a stack or grid gap. Default: `var(--ki-space-xs)`.
- `--ki-layout-spacing-xxs`: The xxs spacing step for a stack or grid gap. Default: `var(--ki-space-xxs)`.
- `--ki-motion-duration-fast`: Fast interaction transition duration. Default: onmars `var(--ki-duration-fast)`, material3 `100ms`.
- `--ki-motion-easing-standard`: Standard interaction transition easing curve. Default: onmars `var(--ki-easing-standard)`, material3 `cubic-bezier(0.2,0,0,1)`.
- `--ki-outline-low-em`: semantic color for outline low em. Default: onmars `light-dark(rgba(24,22,19,0.1),rgba(255,250,240,0.1))`, material3 `light-dark(#e7e0ec,#36343b)`.
- `--ki-progress-linear-radius`: dimension used by the progress component for linear radius. Default: `var(--ki-radius-round)`.
- `--ki-typography-family-body`: semantic font family for typography family body. Default: `var(--ki-font-family-body)`.
- `--ki-typography-family-mono`: semantic font family for typography family mono. Default: `var(--ki-font-family-mono)`.
- `--ki-typography-line-height-body-1`: semantic dimension for typography line height body 1. Default: `var(--ki-font-line-height-body-1)`.
- `--ki-typography-size-body-1`: semantic dimension for typography size body 1. Default: `var(--ki-font-size-body-1)`.
- `--ki-typography-weight-body-normal`: semantic font weight for typography weight body normal. Default: `var(--ki-font-weight-body-normal)`.
- `--ki-voice-input-meter-fill-color`: Meter fill color. Default: `var(--ki-progress-indicator-color)`.
- `--ki-voice-input-meter-track-color`: Meter track color. Default: `var(--ki-progress-track-color)`.
- `--ki-voice-input-recording-bg`: Recording bg. Default: `var(--ki-card-bg)`.
- `--ki-voice-input-recording-danger-dot-color`: Recording danger dot color. Default: `var(--ki-surface-danger-high-em)`.
- `--ki-voice-input-recording-fg`: Recording fg. Default: `var(--ki-card-fg)`.
- `--ki-voice-input-recording-radius`: Recording radius. Default: `var(--ki-card-radius)`.
- `--ki-voice-input-status-fg`: Status fg. Default: `var(--ki-text-med-em)`.
