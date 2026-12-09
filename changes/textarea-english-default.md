---
'@kimen/elements': minor
'@kimen/react-native': minor
---

- `ki-textarea` no longer ships Spanish validation messages. Its own messages are in English on every page and device, as on every other field. Set `maxlength-error-text` to replace the length error, with `{max}` standing for the maximum, and `error-text` to word every constraint in the page's language.
- On the web, a missing or short answer shows the browser's message where the browser has one, also on English pages, and Kimen's English text otherwise.
