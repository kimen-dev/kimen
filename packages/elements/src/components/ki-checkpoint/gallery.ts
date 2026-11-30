import type { VisualGallery } from '../../../browser-tests/visual/galleries';

export default {
  width: 392,
  html: [
    '<ki-checkpoint checkpoint-id="before-series" label="Before chart edits" time="14:02" restorable consequence="Edits after this point will be undone."></ki-checkpoint>',
    '<ki-checkpoint label="Before data import" time="10:07"></ki-checkpoint>',
  ].join(''),
} satisfies VisualGallery;
