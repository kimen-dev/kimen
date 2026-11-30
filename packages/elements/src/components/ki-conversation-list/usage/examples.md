# Using ki-conversation-list

Find and manage previous assistant conversations.

Set `current` to the open conversation ID and replace the `items` array when the application changes history. Dates use the local calendar. Search matches conversation titles. Press Enter to save an inline title change or Escape to cancel. Deletion requires a second, explicit choice.

```html
<ki-conversation-list label="Chats" current="release" searchable items='[{"id":"release","title":"Release notes","updated":"2026-11-30T12:00:00Z","pinned":true},{"id":"chart","title":"Chart review","updated":"2026-11-29T12:00:00Z","running":true}]'></ki-conversation-list>
```
