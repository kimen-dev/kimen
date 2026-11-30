import type { VisualGallery } from '../../../browser-tests/visual/galleries';

export default {
  width: 392,
  html: [
    '<ki-conversation-list label="Chats" current="release" searchable items=\'[{"id":"release","title":"Release notes","updated":"2026-11-30T12:00:00Z","pinned":true},{"id":"chart","title":"Chart review","updated":"2026-11-29T12:00:00Z","running":true}]\'></ki-conversation-list>',
    '<ki-conversation-list label="Empty history" searchable></ki-conversation-list>',
  ].join(''),
} satisfies VisualGallery;
