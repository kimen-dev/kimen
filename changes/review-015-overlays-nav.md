---
'@kimen/elements': patch
'@kimen/react-native': patch
---

- A vetoed `ki-close` holds over repeated Escape presses and back gestures in `ki-dialog` and `ki-drawer`, and reports `escape`.
- Modal dialogs, drawers, lightboxes and command palettes lock the page scroll while they are open.
- A non-modal `ki-drawer` returns focus to its opener when it closes with focus inside.
- `ki-app-shell` fits the window with enlarged text and aside content, and shows a collapsed sidebar expanded in its mobile drawer.
- `ki-stepper` wraps long titles when stacked and no longer widens the page with a clipped title.
- `ki-menu` filtering ignores diacritics, and the menu keeps a gap from the window edge.
- `ki-menu-item` prints its shortcut with the platform's keys, such as ⌘, or Ctrl+,.
- The `ki-mobile-nav-item` counter no longer covers the icon.
- A `ki-link` underlined on hover no longer grows the line of text it sits in.
- `ki-pagination` removes the load-more button once every result is shown and moves its focus to the count.
