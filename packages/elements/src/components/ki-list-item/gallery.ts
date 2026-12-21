import type { VisualGallery } from '../../../browser-tests/visual/galleries';

export default {
  html: [
    '<ki-list label="Example rows">',
    '<ki-list-item><a href="#reports">Reports</a><span slot="secondary">Last month</span></ki-list-item>',
    '<ki-list-item><ki-icon slot="start" name="file-text"></ki-icon>Quarterly report<span slot="secondary">Updated 2 days ago</span><span slot="end">1.2 MB</span></ki-list-item>',
    '<ki-list-item>Annual summary</ki-list-item>',
    '</ki-list>',
  ].join(''),
} satisfies VisualGallery;
