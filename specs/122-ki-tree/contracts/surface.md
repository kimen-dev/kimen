# Tree surface

| Element | Properties | Default content |
| --- | --- | --- |
| `ki-tree` | `label`, `selection` (`none`, `single`, `multiple`; defaults to `single`), `reorderable` (defaults to false), `pickup-label`, `destination-label`, `request-label`, `cancel-label` | Direct `ki-tree-item` children. |
| `ki-tree-item` | `expanded`, `selected`, `disabled`, `lazy` (all default to false), `href`, `icon-name`, `loading-label` | The item label and direct child `ki-tree-item` elements. The `end` slot holds a status word at the end of the row. |

A tree with an explicit `label` exposes that name to assistive technology.
Provide unique, concise labels where a page contains more than one tree. Use
`icon-name` with a registered Kimen icon. Item icons are decorative.

| Event | Detail | Meaning |
| --- | --- | --- |
| `ki-selection-change` | `{ selectedItems }` | The interaction changed the selected items. |
| `ki-expand` | `{ item }` | The identified branch opened. |
| `ki-collapse` | `{ item }` | The identified branch closed. |
| `ki-load` | `{ item }` | The identified empty lazy branch opened for the first time. |
| `ki-move` | `{ item, from, to }` | A reorderable tree asks to move the item. Cancelable. Each position is `{ parent, index }`. |

A loading handler adds child items to the affected branch. Clear `lazy` to
complete an empty response or to dismiss loading after an error. In catalog
renderers, hosts wire declared actions under the existing action and URL
policies.
