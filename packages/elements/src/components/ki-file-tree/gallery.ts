import type { VisualGallery } from '../../../browser-tests/visual/galleries';

export default {
  width: 760,
  html: `
    <ki-file-tree selected="src/main.ts" preview files-json='[{"path":"src/main.ts","status":"modified","content":"const limit = 8;","highlight":"1"},{"path":"src/chart.ts","status":"added"},{"path":"README.md","status":"deleted"}]'></ki-file-tree>
    <ki-file-tree label="Repository files" files-json='[{"path":"src/main.ts"},{"path":"package.json"}]'></ki-file-tree>
    <ki-file-tree label="Empty project" files-json="[]"></ki-file-tree>
  `,
} satisfies VisualGallery;
