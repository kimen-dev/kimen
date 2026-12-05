---
'@kimen/react-native': minor
---

- Register app-owned native GenUI views per surface using the same validated catalog entries as web.
- Reject incompatible registrations and missing theme groups before mounting complete or streamed subtrees.
- Report native registry rejections at the rejected stream chunk's path.
- Keep actions from mounted views active during unrelated streamed updates.
- Map implicit click, guarded accessibility labels, and scoped native label references.
