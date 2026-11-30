# ki-voice-input

Dictate into a prompt that the person can edit before sending.

```html
<ki-prompt-input id="report" label="Report">
  <ki-voice-input slot="actions" for="report" capture="host" max-duration="30"></ki-voice-input>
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
