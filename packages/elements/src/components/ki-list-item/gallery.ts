import type { VisualGallery } from '../../../browser-tests/visual/galleries';

export default {
  html: [
    '<ki-list label="Example rows">',
    '<ki-list-item><a href="#reports">Reports</a><span slot="secondary">Last month</span></ki-list-item>',
    '<ki-list-item><span slot="start">S</span>Primary text<span slot="secondary">Secondary text</span><span slot="end">E</span></ki-list-item>',
    '<ki-list-item>Plain item</ki-list-item>',
    '</ki-list>',
  ].join(''),
} satisfies VisualGallery;
