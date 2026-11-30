import type { VisualGallery } from '../../../browser-tests/visual/galleries';

export default {
  width: 392,
  html: [
    '<ki-plan heading="Report" state="running"><ki-plan-step state="done">Read the runs</ki-plan-step><ki-plan-step state="running" detail="Grouping by service">Chart failures</ki-plan-step><ki-plan-step>Write the summary</ki-plan-step></ki-plan>',
    '<ki-plan heading="Migration" state="proposed"><ki-plan-step>Back up the users table</ki-plan-step><ki-plan-step>Run the migration on staging</ki-plan-step></ki-plan>',
    '<ki-plan heading="Archive" state="done"><ki-plan-step state="failed" detail="The archive could not be read">Read the archive</ki-plan-step><ki-plan-step state="skipped">Write the report</ki-plan-step></ki-plan>',
  ].join(''),
} satisfies VisualGallery;
