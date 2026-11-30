import type { VisualGallery } from '../../../browser-tests/visual/galleries';

export default {
  width: 760,
  html: `
    <ki-artifact heading="Launch week" kind="html" version="3" versions="3" srcdoc="&lt;h1&gt;Launch week&lt;/h1&gt;&lt;p&gt;Five new components, one a day.&lt;/p&gt;"></ki-artifact>
    <ki-artifact heading="Launch source" kind="html" view="code" srcdoc="&lt;h1&gt;Launch week&lt;/h1&gt;"></ki-artifact>
    <ki-artifact heading="Report"></ki-artifact>
  `,
} satisfies VisualGallery;
