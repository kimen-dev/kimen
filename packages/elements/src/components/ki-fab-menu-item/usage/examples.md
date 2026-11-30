# Floating action menu item examples

Place commands and links directly inside a menu and supply visible labels.

```html
<ki-fab-menu label="Create">
  <ki-fab-menu-item value="message">New message</ki-fab-menu-item>
  <ki-fab-menu-item href="/events/new">New event</ki-fab-menu-item>
</ki-fab-menu>
```

The command reports `message` through the parent menu's `ki-select` event.
The link reports `New event` and follows its native destination.

## Native links for static pages

Use the authored anchor for static pages, search engines, and agents that read HTML. Put one direct anchor in the default slot. Its URL takes precedence over the item’s `href`, which links after registration. Before registration it is an ordinary link. Inside the registered menu, the component sets the anchor’s role to `menuitem` and its `tabindex` to `-1`. Open the menu with Enter or an arrow key, move with the arrows, activate with Enter or Space, and use Escape to return to the trigger.

Put native link attributes such as `target`, `rel` and `download` on the anchor itself.

```html
<ki-fab-menu label="Create">
  <ki-fab-menu-item><a href="/messages/new">New message</a></ki-fab-menu-item>
  <ki-fab-menu-item><a href="/events/new">New event</a></ki-fab-menu-item>
</ki-fab-menu>
```
