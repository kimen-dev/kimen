# Toolbar examples

Use `variant="quaternary"` for toolbar commands. Reserve `variant="ghost"`
for actions presented as links.

## Floating formatting controls

```html
<ki-toolbar label="Formatting">
  <ki-button variant="quaternary" size="sm">Bold</ki-button>
  <ki-divider orientation="vertical"></ki-divider>
  <ki-button variant="quaternary" size="sm">Insert link</ki-button>
</ki-toolbar>
```

Give icon-only actions their own label. With ToggleIconButton available, a
`ki-icon-button` with `toggle`, `selected` and `label="Bold"` owns the
pressed state and activation of the Bold command.

## Inline view options

```html
<ki-toolbar variant="inline" label="View options">
  <ki-button variant="quaternary" size="sm">Zoom in</ki-button>
  <ki-button variant="quaternary" size="sm">Zoom out</ki-button>
</ki-toolbar>
```

Place the toolbar next to the content it controls. The inline surface sits
in the page flow without a shadow.

## Docked message actions

```html
<ki-toolbar label="Message actions" variant="docked" tone="vibrant" hide-on-scroll>
  <ki-button variant="quaternary" size="sm">Archive</ki-button>
  <ki-button variant="quaternary" size="sm">Mark unread</ki-button>
</ki-toolbar>
```

Reserve the bottom edge for the toolbar and leave space for its minimum
height plus `env(safe-area-inset-bottom, 0px)` below page content. Use this
variant on compact pages without MobileNav.

## Floating with a FAB

When `ki-fab` is available, register it alongside the toolbar and buttons
when using direct imports. Give the FAB a label and use its named slot.

```html
<ki-toolbar label="Message actions" tone="vibrant">
  <ki-button variant="quaternary" size="sm">Archive</ki-button>
  <ki-fab slot="fab" label="Reply"></ki-fab>
</ki-toolbar>
```

This companion action follows the toolbar in the Tab sequence. Handle actions
on the slotted controls. The toolbar coordinates navigation and placement.
