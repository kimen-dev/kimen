---
'@kimen/elements': minor
'@kimen/tokens': patch
'@kimen/react-native': patch
---

Fixes from the 0.15 review for content, state, media and assistant components:

- `ki-video` says when it cannot load or play, with the localizable `errorLabel` and `status` part, and its focus ring is now two-tone.
- `ki-card`: slotted header headings keep no browser margins, and the elevated card stands out from the page.
- Searches in `ki-conversation-list` and `ki-transcript` ignore Latin diacritics, on the web and React Native, and so does the mention highlight of `ki-prompt-input`.
- The delete dialog of `ki-conversation-list` shows the title and no internal identifier.
- A disabled `ki-prompt-input` looks disabled, its slotted tools included.
- `ki-tool-call` writes a rounded duration in the page language (`locale` no longer defaults to `en`), and Retry looks like a button.
- `ki-writing-assistant` keeps its pending suggestion when it moves in the document, and its toolbar follows the field's corners.
- `ki-badge` truncates a label longer than its container, `ki-avatar-group` overlaps less at `xxs` and `xs`, the neutral `ki-toast` has an information glyph, `ki-plan-step` marks line up with their text, a failed `ki-workflow-node` has an icon and the speed picker of `ki-audio` draws the chevron of `ki-select`.
