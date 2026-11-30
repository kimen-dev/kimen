import type { VisualGallery } from '../../../browser-tests/visual/galleries';

export default {
  width: 392,
  html: [
    '<ki-context-meter used="128000" max="200000" segments=\'[{"label":"Files","value":52100},{"label":"Conversation","value":75900}]\' compactable></ki-context-meter>',
    '<ki-context-meter used="182000" max="200000"></ki-context-meter>',
    '<ki-context-meter used="0" max="200000"></ki-context-meter>',
  ].join(''),
} satisfies VisualGallery;
