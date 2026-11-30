import type { VisualGallery } from '../../../browser-tests/visual/galleries';

export default {
  html: `<ki-voice-input capture="host"></ki-voice-input>
<ki-voice-input capture="host" state="permission"></ki-voice-input>
<ki-voice-input capture="host" state="listening" elapsed="7" level="0.62"></ki-voice-input>
<ki-voice-input capture="host" state="transcribing"></ki-voice-input>
<ki-voice-input capture="host" state="denied"></ki-voice-input>`,
} satisfies VisualGallery;
