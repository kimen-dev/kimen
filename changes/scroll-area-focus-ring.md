---
'@kimen/elements': patch
---

Focusable scroll areas draw one 2px ring inside their edge, the only exception to the double focus ring. A scrolling `ki-table` now draws it inside its edge, and its sticky header repeats the ring's edges so the ring stays visible above it. `ki-scroller`, `ki-code-block`, `ki-terminal`, `ki-chart` and `ki-conversation` already followed the rule.
