import type { VisualGallery } from '../../../browser-tests/visual/galleries';

const controls = `
  search-label="Search runs"
  filters='[{"key":"status","label":"Status","multiple":true,"options":[{"value":"failed","label":"Failed"},{"value":"passed","label":"Passed"}]},{"key":"owner","label":"Owner","options":[{"value":"ana","label":"Ana"}]}]'
  time-ranges='[{"value":"all","label":"Any time"},{"value":"week","label":"Last 7 days"}]'`;

const manyRanges = JSON.stringify(
  [
    ['all', 'Any time'],
    ['day', 'Last day'],
    ['week', 'Last week'],
    ['month', 'Last month'],
    ['quarter', 'Last quarter'],
    ['year', 'Last year'],
  ].map(([value, label]) => ({ value, label })),
);

export default {
  width: 710,
  html: `<div style="display:grid;gap:var(--ki-space-3xl)">
    <ki-filter-bar ${controls} label="All runs" results="212"></ki-filter-bar>
    <ki-filter-bar ${controls} label="Failed runs" results="24" value='{"status":["failed"],"owner":"ana","timeRange":"week"}'></ki-filter-bar>
    <ki-filter-bar ${controls} label="Deployment runs" style="inline-size:300px" results="0" value='{"search":"deploy","status":["passed"]}'></ki-filter-bar>
    <ki-filter-bar label="Run history" time-ranges='${manyRanges}' value='{"timeRange":"month"}' results="12"></ki-filter-bar>
  </div>`,
} satisfies VisualGallery;

export const openFilterGallery = {
  width: 580,
  minHeight: 360,
  html: `<ki-filter-bar ${controls} label="Filter runs" value='{"status":["failed"]}'></ki-filter-bar>`,
  prepare: (target: HTMLElement) => {
    const bar = target.querySelector('ki-filter-bar');
    const menu = bar?.shadowRoot?.querySelector('ki-menu');
    if (menu) menu.open = true;
    return Promise.resolve();
  },
} satisfies VisualGallery;
