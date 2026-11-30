import type { VisualGallery } from '../../../browser-tests/visual/galleries';

export default {
  html: `<ki-time-slot-picker label="Book a demo" name="appointment" locale="en-GB"
  time-zone="Europe/Madrid" time-zones="Europe/Madrid,UTC" duration="30" value="2026-12-01T09:00:00Z"
  slots-json='[{"start":"2026-12-01T08:00:00Z","available":true},{"start":"2026-12-01T08:30:00Z","available":false},{"start":"2026-12-01T09:00:00Z","available":true},{"start":"2026-12-01T09:30:00Z","available":true},{"start":"2026-12-02T09:00:00Z","available":true},{"start":"2026-12-03T09:00:00Z","available":false}]'></ki-time-slot-picker>
<ki-time-slot-picker label="Unavailable schedule"></ki-time-slot-picker>`,
} satisfies VisualGallery;
