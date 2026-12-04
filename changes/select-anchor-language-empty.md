---
'@kimen/elements': patch
'@kimen/react': patch
---

- Select keeps its top-layer list aligned on browsers without CSS anchor positioning.
- Option language and direction carry through to popup rows and the selected label.
- Select honors an explicit empty value from a property write, React, or a late HTML attribute, including when options arrive later.
