import type { VisualGallery } from '../../../browser-tests/visual/galleries';

export default {
  width: 560,
  html: `
    <ki-json-viewer label="Tool result" expand="2" json='{"tool":"search","input":{"query":"form"},"count":3,"partial":false,"error":null}'></ki-json-viewer>
    <ki-json-viewer label="Folded response" expand="0" json='[1,2,3]'></ki-json-viewer>
    <ki-json-viewer label="Invalid input" json="{"></ki-json-viewer>
  `,
} satisfies VisualGallery;
