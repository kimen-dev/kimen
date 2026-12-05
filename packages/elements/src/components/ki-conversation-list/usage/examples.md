# Using ki-conversation-list

Find and manage previous assistant conversations.

Set `current` to the open conversation ID and replace the `items` array when the application changes history. Dates use the local calendar. Search matches conversation titles. Press Enter to save an inline title change or Escape to cancel. Deletion requires a second, explicit choice.

```html
<ki-conversation-list label="Chats" current="release" searchable items='[{"id":"release","title":"Release notes","updated":"2026-11-30T12:00:00Z","pinned":true},{"id":"chart","title":"Chart review","updated":"2026-11-29T12:00:00Z","running":true}]'></ki-conversation-list>
```

Set `href` on a typed item to make the row a link. Use `metadata` for optional plain text such as a date and author. Host code can merge another page by ID into the array. Search covers the loaded rows.

```ts
history.items = [
  {
    id: 'release',
    title: 'Release notes',
    updated: '2026-12-04T12:00:00Z',
    href: '/chats/release',
    metadata: '4 Dec · Ada',
  },
];
history.current = 'release';
history.readOnly = true;
```

A link follows its destination. Rows without a supported destination emit `ki-open-conversation`. Use the JavaScript `items` property for destinations. HTML and GenUI JSON items use open buttons.
