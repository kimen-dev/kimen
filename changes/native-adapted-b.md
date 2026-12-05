---
'@kimen/react-native': patch
---

- FAB menus follow the measured opener through layout changes and keep actions inside the safe area.
- Collapsing an AI disclosure dismisses native windows inside its body. State owned above the disclosure survives collapse.
- Conversation exposes the transcript name without adding a heading and keeps message authors and controls individually reachable.
- Composed toolbar actions move into More actions in authored order and invoke their current callbacks.
