import type { VisualGallery } from '../../../browser-tests/visual/galleries';

export default {
  width: 560,
  html: `
    <ki-diff filename="palette.ts" old="const limit = 10;" new="const limit = 8;" actions></ki-diff>
    <ki-diff layout="split" label="Split changes" filename="palette.ts" old="const limit = 10;" new="const limit = 8;"></ki-diff>
    <ki-diff old="old&#10;0&#10;1&#10;2&#10;3&#10;4&#10;5&#10;6&#10;7&#10;8&#10;end" new="new&#10;0&#10;1&#10;2&#10;3&#10;4&#10;5&#10;6&#10;7&#10;8&#10;end"></ki-diff>
    <ki-diff></ki-diff>
    <ki-diff patch="invalid"></ki-diff>
  `,
} satisfies VisualGallery;
