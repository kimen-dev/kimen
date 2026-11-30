import type { VisualGallery } from '../../../browser-tests/visual/galleries';

export default {
  width: 392,
  html: [
    '<ki-file-card name="q3-runs.csv" type="CSV" size="1468006" action="remove"></ki-file-card>',
    '<ki-file-card name="weekly-report.md" type="Markdown" size="6000" action="download"></ki-file-card>',
    '<ki-file-card name="spec-v2.pdf" type="PDF" state="uploading" progress="64" action="remove"></ki-file-card>',
    '<ki-file-card name="recording.mov" type="MOV" state="error" error-label="Too large, 25 MB at most" action="remove"></ki-file-card>',
  ].join(''),
} satisfies VisualGallery;
