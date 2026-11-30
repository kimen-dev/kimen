# Using ki-command-palette

Set `open` from an application button or shortcut. Use the `commands` JavaScript property or direct `ki-command` children with unique values. Listen for `ki-command` and route its `detail.id` to an application action.

The search matches characters in order, even when letters are omitted. Up and Down move the active result, Enter runs it, and Escape returns focus to the invoker. Recent commands appear when the query is empty. Call `setGlobalShortcut()` in JavaScript to opt into the document shortcut. Editable controls keep their shortcuts by default. Trusted apps can call `setGlobalShortcut(true, { inEditable: true })` to reserve the chord there. The command handler runs after the modal closes and focus returns. The default `shortcut` is `Mod+K`, which uses Command on Apple platforms and Control elsewhere. Change it with a modifier chord such as `Ctrl+Shift+K`.

```html
<ki-command-palette open>
  <ki-command value="deploy" group="Actions" icon-name="rocket" shortcut="Mod+D">Deploy Billing API</ki-command>
  <ki-command value="ask" group="Actions" shortcut="Mod+J">Ask the agent</ki-command>
  <ki-command value="overview" group="Go to" icon-name="layout-dashboard">Overview</ki-command>
  <ki-command value="settings" group="Go to" icon-name="settings" shortcut="Mod+,">Settings</ki-command>
</ki-command-palette>
```
