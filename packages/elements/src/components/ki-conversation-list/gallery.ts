import type { VisualGallery } from '../../../browser-tests/visual/galleries';

function daysAgo(days: number): number {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(12, 0, 0, 0);
  return date.getTime();
}

const items = [
  { id: 'release', title: 'Release notes', updated: daysAgo(5), pinned: true },
  { id: 'chart', title: 'Chart review', updated: daysAgo(0) },
  { id: 'weekly', title: 'Weekly report', updated: daysAgo(0), running: true },
  { id: 'layout', title: 'Layout revisions', updated: daysAgo(1) },
  { id: 'reports', title: 'Report archive', updated: daysAgo(4) },
  { id: 'getting-started', title: 'Getting started', updated: '2025-01-15T12:00:00Z' },
];

export default {
  width: 392,
  html: [
    `<ki-conversation-list label="Chats" current="chart" searchable items='${JSON.stringify(items)}'></ki-conversation-list>`,
    '<ki-conversation-list label="Empty history" searchable></ki-conversation-list>',
  ].join(''),
} satisfies VisualGallery;
