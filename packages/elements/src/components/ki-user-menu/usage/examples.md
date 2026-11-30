# Using ki-user-menu

Set `name`, `email` and an optional `workspace`. Use `avatar-src` for an image and `avatar-initials` for its fallback. Signed-in identity is always in the header. Add `ki-menu-item` children for account actions. Sign out is supplied by the component.

Set `theme` to `light`, `dark` or `system` to offer those choices. Arrow keys, Home, End and typing move through actions, Enter selects, and Escape returns focus to the avatar. Read `detail.value` on `ki-select` to apply the selected scheme, switch workspace, run a custom action or sign out.

Supply additional actions as direct `ki-menu-item` children with no `type` or with `type="item"`.

```html
<ki-user-menu name="Mars" email="mars@example.com" workspace="Acme Studio" theme="system" open>
  <ki-menu-item value="profile"><ki-icon slot="start" name="user"></ki-icon>Profile</ki-menu-item>
  <ki-menu-item value="settings" shortcut="Mod+,"><ki-icon slot="start" name="settings"></ki-icon>Settings</ki-menu-item>
  <ki-menu-item value="help">Help and docs</ki-menu-item>
</ki-user-menu>
```
