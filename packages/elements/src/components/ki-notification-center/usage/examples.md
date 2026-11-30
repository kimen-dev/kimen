# Using ki-notification-center

Use `items` in JavaScript for notification data with multiple actions, or direct `ki-notification` children for declarative data. An optional `for` points to your own notification button by ID. The built-in bell displays the unread count.

Activate a row to mark it read. Mark all as read announces the number of items changed, including items outside the active filter. The `ki-select` event reports the row or action in `detail.value`, with `detail.id` on item actions and `detail.readIds` on read changes. Persist those changes in the application when supplying a new feed. Pending reads follow existing item IDs through feed updates, and every bulk action announces its own count. Escape returns focus to the bell.

```html
<ki-notification-center open settings-label="Notification settings" view-all-label="View all notifications">
  <ki-notification value="mention" heading="Ana mentioned you" group="Today" time="4 min ago" actor="AG" mention>Can you check the dark palette?</ki-notification>
  <ki-notification value="deployment" heading="Deploy failed" group="Today" time="18 min ago" icon-name="circle-x" action-label="View logs">Search index</ki-notification>
  <ki-notification value="report" heading="Weekly report is ready" group="Earlier" time="Yesterday" read></ki-notification>
</ki-notification-center>
```
