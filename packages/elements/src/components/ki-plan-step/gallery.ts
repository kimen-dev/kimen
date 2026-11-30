import type { VisualGallery } from '../../../browser-tests/visual/galleries';

export default {
  width: 392,
  html: [
    '<ki-plan heading="Report"><ki-plan-step state="running" detail="Reading the daily runs">Read the files</ki-plan-step></ki-plan>',
    '<ki-plan heading="Statuses"><ki-plan-step>Pending step</ki-plan-step><ki-plan-step state="done">Completed step</ki-plan-step><ki-plan-step state="failed">Failed step</ki-plan-step><ki-plan-step state="skipped">Skipped step</ki-plan-step></ki-plan>',
  ].join(''),
} satisfies VisualGallery;
