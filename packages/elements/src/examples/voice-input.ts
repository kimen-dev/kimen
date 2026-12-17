export const voiceInputDemo = `<ki-prompt-input id="report" label="Report">
  <ki-voice-input slot="tools" for="report" capture="host" max-duration="30"></ki-voice-input>
</ki-prompt-input>`;

function respondToCapture(
  this: HTMLKiVoiceInputElement,
  event: KiVoiceInputCustomEvent<{ action: 'start' | 'stop'; maxDuration: number }>,
): void {
  const listening = event.detail.action === 'start';
  this.elapsed = listening ? 1 : 0;
  this.level = listening ? 0.62 : 0;
  this.state = listening ? 'listening' : 'idle';
  if (!listening && this.target) void this.deliverTranscript('The report is ready.');
}

export function connectVoiceInputDemos(root: ParentNode): void {
  for (const voice of root.querySelectorAll('ki-voice-input')) {
    voice.addEventListener('ki-record-request', respondToCapture);
  }
}
import type { KiVoiceInputCustomEvent } from '../components';
